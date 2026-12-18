import { BadRequestException, Inject, Injectable, Logger, NotFoundException, OnApplicationBootstrap, ServiceUnavailableException } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';
import { buildLabeled, buildWindows, componentSampleAt, COMPONENT_FEATURE_NAMES, featuresAt, FEATURE_NAMES, previousFeaturesAt, type ComponentRow, type FlightRow, type InspectionRow, type ItemRow, type LogRow } from './features';

const ALGORITHM_URL = process.env.ALGORITHM_URL || 'http://127.0.0.1:8000';

type PythonAlert = {
    component_id: number | null;
    action_id: number | null;
    kind: 'ANOMALY' | 'WEAR' | 'MAINTENANCE';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
    anomaly_score: number;
    wear_percent: number | null;
    rul_percent: number | null;
    model_version: string;
    calculated_at: string;
};

type PythonResult = {
    anomaly_score: number;
    is_anomaly: boolean;
    components: { component_id: number; wear_percent: number; rul_percent: number }[];
    alerts: PythonAlert[];
};

@Injectable()
export class PredictionsService implements OnApplicationBootstrap {
    private readonly logger = new Logger(PredictionsService.name);

    constructor(@Inject(PrismaService) private readonly prisma: PrismaService) { }

    onApplicationBootstrap() {
        this.bootstrap(12);
    }

    private async bootstrap(attempts: number) {
        try {
            await this.ensureTrained();
        } catch {
            if (attempts > 1) setTimeout(() => this.bootstrap(attempts - 1), 10_000);
            else this.logger.warn(`Algorithm service is not reachable at ${ALGORITHM_URL}. The models will be trained on the first prediction.`);
        }
    }

    private async loadHistory(itemId?: number) {
        const where = itemId ? { item_id: itemId } : {};
        const [items, components, flights, logs] = await Promise.all([
            this.prisma.inventory.findMany({ where, select: { item_id: true, engine_hours: true, allowed_hours: true } }),
            this.prisma.components.findMany({ where, select: { component_id: true, item_id: true, component_name: true } }),
            this.prisma.flights.findMany({ where, select: { item_id: true, flight_date: true, flight_hours: true, load_factor: true, wear_zone_avg: true, egt_c: true, vibration_ips: true, oil_pressure_psi: true } }),
            this.prisma.maintenance_logs.findMany({ where, select: { item_id: true, component_id: true, performed_at: true, action: { select: { interval_flight_hours: true } } } }),
        ]);

        return {
            items: items.map((i): ItemRow => ({ item_id: i.item_id, engine_hours: Number(i.engine_hours), allowed_hours: Number(i.allowed_hours ?? 0) })),
            components: components as ComponentRow[],
            flights: flights.map((f): FlightRow => ({
                item_id: f.item_id,
                flight_date: f.flight_date,
                flight_hours: Number(f.flight_hours),
                load_factor: Number(f.load_factor ?? 0),
                wear_zone_avg: Number(f.wear_zone_avg ?? 1),
                egt_c: Number(f.egt_c ?? 0),
                vibration_ips: Number(f.vibration_ips ?? 0),
                oil_pressure_psi: Number(f.oil_pressure_psi ?? 0),
            })),
            logs: logs.map((l): LogRow => ({
                item_id: l.item_id,
                component_id: l.component_id,
                performed_at: l.performed_at,
                corrective: l.action.interval_flight_hours === 0,
                interval: l.action.interval_flight_hours,
            })),
        };
    }

    private async loadInspections(): Promise<InspectionRow[]> {
        const rows = await this.prisma.component_inspections.findMany();
        return rows.map((r) => ({ ...r, engine_hours_at: Number(r.engine_hours_at), wear_percent: Number(r.wear_percent) }));
    }

    async trainModel() {
        const [{ items, components, flights, logs }, inspections] = await Promise.all([this.loadHistory(), this.loadInspections()]);
        const { healthy, healthyPrevious, faulty, faultyPrevious } = buildWindows(flights, logs, inspections);
        const labeled = buildLabeled(items, components, flights, logs, inspections);
        if (healthy.length < 50 || labeled.length < 50) throw new BadRequestException('Not enough history to train the models');

        try {
            const { data } = await axios.post(`${ALGORITHM_URL}/train`, { feature_names: FEATURE_NAMES, component_feature_names: COMPONENT_FEATURE_NAMES, healthy, healthy_previous: healthyPrevious, faulty, faulty_previous: faultyPrevious, labeled });
            this.logger.log(`Models trained: ${JSON.stringify(data)}`);
            return data;
        } catch {
            throw new ServiceUnavailableException('Algorithm service is currently unavailable');
        }
    }

    private async ensureTrained() {
        const { data } = await axios.get(`${ALGORITHM_URL}/health`);
        if (!data.trained) await this.trainModel();

        await this.scanFleet();
    }

    async scanFleet() {
        const items = await this.prisma.inventory.findMany({ select: { item_id: true } });
        let anomalies = 0;
        for (const { item_id } of items) {
            const result = await this.getPredictionForItem(item_id);
            if (result.is_anomaly) anomalies++;
        }
        this.logger.log(`Aircraft scan: ${anomalies} of ${items.length} aircraft flagged as anomalous`);
        return { aircraft: items.length, anomalies };
    }

    async getPredictionForItem(itemId: number) {
        const [{ items, components, flights, logs }, actions] = await Promise.all([
            this.loadHistory(itemId),
            this.prisma.maintain_actions.findMany({ where: { series: { Inventory: { some: { item_id: itemId } } }, interval_flight_hours: { gt: 0 } } }),
        ]);
        if (!items[0]) throw new NotFoundException(`Item with ID ${itemId} not found`);

        const now = new Date();
        const features = featuresAt(now, flights, logs);
        const result = await this.callPredict({
            item_id: itemId,
            features,
            previous_features: previousFeaturesAt(now, flights, logs),
            components: components.map((c) => componentSampleAt(now, items[0], c, flights, logs)),
            hours_since_last_maintenance: features[0],
            maintenance_thresholds: actions.map((a) => ({
                action_id: a.action_id,
                action_name: a.action_name,
                interval_flight_hours: a.interval_flight_hours,
                interval_months: a.interval_months,
            })),
        });

        await this.store(itemId, result.alerts);
        return { item_id: itemId, features: Object.fromEntries(FEATURE_NAMES.map((n, i) => [n, features[i]])), ...result };
    }

    private async callPredict(payload: object): Promise<PythonResult> {
        const send = async () => (await axios.post<PythonResult>(`${ALGORITHM_URL}/predict`, payload)).data;
        try {
            return await send();
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 409) {
                await this.trainModel();
                return send();
            }
            throw new ServiceUnavailableException('Algorithm service is currently unavailable');
        }
    }

    private async store(itemId: number, alerts: PythonAlert[]) {
        await this.prisma.$transaction([
            this.prisma.model_predictions_cache.deleteMany({ where: { item_id: itemId, status: 'OPEN', assigned_to_id: null } }),
            this.prisma.model_predictions_cache.createMany({
                data: alerts.map((a) => ({
                    item_id: itemId,
                    component_id: a.component_id,
                    action_id: a.action_id,
                    anomaly_score: a.anomaly_score,
                    is_anomaly: a.kind === 'ANOMALY',
                    wear_percent: a.wear_percent,
                    rul_percent: a.rul_percent,
                    model_version: a.model_version,
                    kind: a.kind,
                    severity: a.severity,
                    status: a.severity === 'LOW' ? 'RESOLVED' : 'OPEN',
                    message: a.message,
                    calculated_at: new Date(a.calculated_at),
                })),
            }),
        ]);
        await this.refreshReadiness(itemId);
    }

    async refreshReadiness(itemId: number) {
        const open = await this.prisma.model_predictions_cache.findMany({
            where: { item_id: itemId, status: { in: ['OPEN', 'IN_PROGRESS'] } },
            select: { severity: true },
        });
        const severities = open.map((o) => o.severity);
        const readiness = severities.includes('CRITICAL') ? 'GROUNDED' : severities.includes('HIGH') ? 'LIMITED' : 'READY';
        await this.prisma.inventory.update({ where: { item_id: itemId }, data: { readiness } });
    }
}
