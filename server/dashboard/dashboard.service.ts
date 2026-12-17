import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { parse } from '../common/validation';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.guard';
import { planRoute, type Cell, type GridMap } from './route-planner';
import { PredictionsService } from '../predictions/predictions.service';

const modelSchema = z.object({
    name: z.string().trim().min(1).max(80),
    manufacturer: z.string().trim().min(1),
    type: z.string().trim().min(1),
});

const aircraftSchema = z.object({
    tailNumber: z.string().trim().min(1),
    serialNumber: z.string().trim().min(1),
    modelId: z.number().int().positive(),
    seriesCode: z.string().trim().min(1),
    baseName: z.string().trim().min(1),
    readiness: z.enum(['READY', 'LIMITED', 'GROUNDED']),
    engineHours: z.number().min(0),
    flightCount: z.number().int().min(0),
});

const closeSchema = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']), notes: z.string().trim().min(1) });

const userUpdateSchema = z.object({
    role: z.enum(['ADMIN', 'USER']).optional(),
    active: z.boolean().optional(),
    techLevel: z.enum(['A', 'B']).nullable().optional(),
});

const cellSchema = z.tuple([z.number().int().min(0).max(200), z.number().int().min(0).max(200)]);

const planSchema = z.object({ aircraftId: z.number().int().positive(), start: cellSchema, goal: cellSchema });

type Season = 'WINTER' | 'SPRING' | 'SUMMER' | 'AUTUMN';

function seasonOf(d: Date): Season {
    const m = d.getMonth();
    if (m === 11 || m <= 1) return 'WINTER';

    if (m <= 4) return 'SPRING';

    if (m <= 7) return 'SUMMER';

    return 'AUTUMN';
}

const day = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : '');

@Injectable()
export class DashboardService {
    constructor(
        @Inject(PrismaService) private readonly prisma: PrismaService,
        @Inject(PredictionsService) private readonly predictions: PredictionsService,
    ) { }

    async getModels() {
        const models = await this.prisma.models.findMany({ include: { type: true }, orderBy: { model_name: 'asc' } });
        return models.map((m) => ({ id: m.model_id, name: m.model_name, manufacturer: m.manufacturer ?? '', type: m.type.type_name }));
    }

    async createModel(body: unknown) {
        const { name, manufacturer, type } = parse(modelSchema, body);

        const exists = await this.prisma.models.findUnique({ where: { model_name: name } });
        if (exists) throw new BadRequestException('A model with this name already exists');

        const typeRow = await this.prisma.types.upsert({ where: { type_name: type }, update: {}, create: { type_name: type } });
        const m = await this.prisma.models.create({ data: { model_name: name, manufacturer, type_id: typeRow.type_id } });
        return { id: m.model_id, name: m.model_name, manufacturer: m.manufacturer ?? '', type: typeRow.type_name };
    }

    async deleteModel(id: number) {
        const inUse = await this.prisma.inventory.count({ where: { series: { model_id: id } } });
        if (inUse > 0) throw new BadRequestException('Model is in use by aircraft');

        await this.prisma.$transaction([
            this.prisma.maintain_actions.deleteMany({ where: { series: { model_id: id } } }),
            this.prisma.series.deleteMany({ where: { model_id: id } }),
            this.prisma.models.delete({ where: { model_id: id } }),
        ]);
        return { ok: true };
    }

    async getAircraft() {
        const [items, health, lastLogs] = await Promise.all([
            this.prisma.inventory.findMany({ include: { series: true, bases: true }, orderBy: { tail_number: 'asc' } }),
            this.latestHealth(),
            this.prisma.maintenance_logs.groupBy({ by: ['item_id'], _max: { performed_at: true } }),
        ]);

        const lastByItem = new Map(lastLogs.map((l) => [l.item_id, l._max.performed_at]));

        return items.map((a) => {
            const h = health.get(a.item_id);
            return {
                id: a.item_id,
                tailNumber: a.tail_number,
                serialNumber: a.serial_number,
                modelId: a.series.model_id,
                seriesCode: a.series.series_code,
                baseName: a.bases.base_name,
                engineHours: Math.round(Number(a.engine_hours)),
                flightCount: a.flight_count,
                lastMaintenance: day(lastByItem.get(a.item_id)),
                wearPercent: h?.wear == null ? null : Math.round(h.wear),
                rulPercent: h?.rul == null ? null : Math.round(h.rul),
                anomalyScore: h ? Number(h.anomaly.toFixed(2)) : 0,
                readiness: a.readiness,
            };
        });
    }

    private async latestHealth() {
        const rows = await this.prisma.$queryRaw<{ item_id: number; wear: number | null; rul: number | null; anomaly: number }[]>`
            SELECT item_id, MAX(wear_percent)::float AS wear, MIN(rul_percent)::float AS rul, MAX(anomaly_score)::float AS anomaly
            FROM "Model_predictions_cache" c
            WHERE kind <> 'MAINTENANCE'
              AND calculated_at = (SELECT MAX(calculated_at) FROM "Model_predictions_cache" WHERE item_id = c.item_id AND kind <> 'MAINTENANCE')
            GROUP BY item_id`;
        return new Map(rows.map((r) => [r.item_id, r]));
    }

    async saveAircraft(body: unknown, id?: number) {
        const a = parse(aircraftSchema, body);

        const series = await this.prisma.series.upsert({
            where: { model_id_series_code: { model_id: a.modelId, series_code: a.seriesCode } },
            update: {},
            create: { model_id: a.modelId, series_code: a.seriesCode },
        });
        const base = await this.prisma.bases.upsert({
            where: { base_name: a.baseName },
            update: {},
            create: { base_name: a.baseName, location_type: 'BASE' },
        });

        const data = {
            tail_number: a.tailNumber,
            serial_number: a.serialNumber,
            series_id: series.series_id,
            base_id: base.base_id,
            readiness: a.readiness,
            engine_hours: a.engineHours,
            flight_count: a.flightCount,
        };

        try {
            if (id) await this.prisma.inventory.update({ where: { item_id: id }, data });
            else await this.prisma.inventory.create({ data });
        } catch {
            throw new BadRequestException('Tail number or serial number already exists');
        }

        const list = await this.getAircraft();
        return list.find((x) => x.tailNumber === a.tailNumber);
    }

    async deleteAircraft(id: number) {
        await this.prisma.inventory.delete({ where: { item_id: id } });
        return { ok: true };
    }

    async getAlerts() {
        const include = {
            component: { select: { component_name: true, location: true } },
            maintain_actions: { select: { action_name: true } },
            assigned_to: { select: { id: true, name: true } },
        } as const;

        const [active, closed] = await Promise.all([
            this.prisma.model_predictions_cache.findMany({
                where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
                include,
                orderBy: { calculated_at: 'desc' },
            }),
            this.prisma.model_predictions_cache.findMany({
                where: { status: { in: ['RESOLVED', 'DISMISSED'] }, severity: { not: 'LOW' } },
                include,
                orderBy: { calculated_at: 'desc' },
                take: 300,
            }),
        ]);

        return [...active, ...closed].map((p) => ({
            id: p.prediction_id,
            aircraftId: p.item_id,
            component: p.component?.component_name ?? p.maintain_actions?.action_name ?? 'Aircraft',
            kind: p.kind,
            severity: p.severity,
            anomalyScore: Number(p.anomaly_score),
            wearPercent: p.wear_percent === null ? null : Math.round(Number(p.wear_percent)),
            rulPercent: p.rul_percent === null ? null : Math.round(Number(p.rul_percent)),
            recommendation: p.message,
            location: p.component?.location ?? '—',
            createdAt: p.calculated_at.toISOString(),
            status: p.status,
            assignedToId: p.assigned_to?.id,
            assignedTo: p.assigned_to?.name,
            notes: p.feedback_notes ?? undefined,
            feedbackCorrect: p.feedback_correct ?? undefined,
        }));
    }

    async takeAlert(id: number, user: AuthUser) {
        const result = await this.prisma.model_predictions_cache.updateMany({
            where: { prediction_id: id, status: 'OPEN' },
            data: { status: 'IN_PROGRESS', assigned_to_id: user.id },
        });
        if (result.count === 0) throw new BadRequestException('This service call was already taken');

        return { ok: true };
    }

    async closeAlert(id: number, body: unknown, user: AuthUser) {
        const { status, notes } = parse(closeSchema, body);

        const alert = await this.prisma.model_predictions_cache.findUnique({
            where: { prediction_id: id },
            include: { inventory: { include: { series: { include: { Maintain_actions: true } } } }, maintain_actions: true },
        });
        if (!alert) throw new NotFoundException('Alert not found');

        if (alert.status !== 'IN_PROGRESS') throw new BadRequestException('Only an active service call can be closed');

        if (alert.assigned_to_id !== user.id && user.role !== 'ADMIN') throw new ForbiddenException('This call is assigned to another technician');

        const now = new Date();
        const action = alert.maintain_actions ?? alert.inventory.series.Maintain_actions[0];

        await this.prisma.$transaction(async (tx) => {
            await tx.model_predictions_cache.update({
                where: { prediction_id: id },
                data: {
                    status,
                    reviewed_by_id: user.id,
                    reviewed_at: now,
                    feedback_correct: status === 'RESOLVED',
                    feedback_notes: notes,
                },
            });

            if (status === 'RESOLVED' && action)
                await tx.maintenance_logs.create({
                    data: {
                        item_id: alert.item_id,
                        action_id: action.action_id,
                        component_id: alert.component_id,
                        prediction_id: id,
                        user_id: user.id,
                        level: user.tech_level ?? action.level,
                        performed_at: now,
                        engine_hours_at: alert.inventory.engine_hours,
                        notes,
                    },
                });
        });

        await this.predictions.refreshReadiness(alert.item_id);
        return { ok: true };
    }

    async getMaintenance(itemId: number) {
        const logs = await this.prisma.maintenance_logs.findMany({
            where: { item_id: itemId },
            include: {
                action: { select: { action_name: true } },
                component: { select: { component_name: true } },
                user: { select: { name: true } },
            },
            orderBy: { performed_at: 'desc' },
        });
        return logs.map((l) => ({
            id: l.log_id,
            aircraftId: l.item_id,
            date: day(l.performed_at),
            technician: l.user?.name ?? '—',
            component: l.component?.component_name ?? l.action.action_name,
            action: l.notes ?? l.action.action_name,
            level: l.level,
        }));
    }

    async getUsers() {
        const users = await this.prisma.user.findMany({ orderBy: [{ role: 'asc' }, { name: 'asc' }] });
        return users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, techLevel: u.tech_level ?? undefined, active: u.active }));
    }

    async updateUser(id: number, body: unknown, admin: AuthUser) {
        const { role, active, techLevel } = parse(userUpdateSchema, body);
        if (id === admin.id && (role === 'USER' || active === false)) throw new BadRequestException('You cannot remove your own admin access');

        const u = await this.prisma.user.update({ where: { id }, data: { role, active, tech_level: techLevel } });
        return { id: u.id, name: u.name, email: u.email, role: u.role, techLevel: u.tech_level ?? undefined, active: u.active };
    }

    async getWearTrend() {
        const rows = await this.prisma.$queryRaw<{ month: Date; wear: number; alerts: number }[]>`
            SELECT date_trunc('month', calculated_at) AS month,
                   ROUND(AVG(wear_percent))::int AS wear,
                   COUNT(*) FILTER (WHERE severity <> 'LOW')::int AS alerts
            FROM "Model_predictions_cache"
            GROUP BY 1
            ORDER BY 1 DESC
            LIMIT 6`;
        return rows.reverse().map((r) => ({
            month: r.month.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
            wear: r.wear,
            alerts: r.alerts,
        }));
    }

    private async loadMap(): Promise<GridMap & { mapId: number; season: Season }> {
        const map = await this.prisma.grid_maps.findFirst({ orderBy: { map_id: 'asc' } });
        if (!map) throw new NotFoundException('No map in the database. Run the seed first.');

        const season = seasonOf(new Date());
        const cells = await this.prisma.map_cells.findMany({ where: { map_id: map.map_id, season: { in: [season, 'ALL'] } } });

        const wear = Array.from({ length: map.rows }, () => new Array<number>(map.cols).fill(1));
        const noFly = Array.from({ length: map.rows }, () => new Array<boolean>(map.cols).fill(false));
        for (const c of cells) {
            if (c.row >= map.rows || c.col >= map.cols) continue;

            wear[c.row][c.col] = Number(c.wear_coefficient);
            noFly[c.row][c.col] = c.is_no_fly;
        }
        return { mapId: map.map_id, season, rows: map.rows, cols: map.cols, wear, noFly };
    }

    async getRouteMap() {
        const [map, bases] = await Promise.all([
            this.loadMap(),
            this.prisma.bases.findMany({ where: { grid_row: { not: null }, grid_col: { not: null } } }),
        ]);
        const aircraftBases = await this.prisma.inventory.findMany({ select: { item_id: true, base_id: true } });
        const baseCell = new Map(bases.map((b) => [b.base_id, [b.grid_row, b.grid_col] as Cell]));

        return {
            season: map.season,
            rows: map.rows,
            cols: map.cols,
            wear: map.wear,
            noFly: map.noFly,
            bases: bases.map((b) => ({ name: b.base_name, cell: [b.grid_row, b.grid_col] as Cell })),
            aircraftBase: Object.fromEntries(aircraftBases.filter((a) => baseCell.has(a.base_id)).map((a) => [a.item_id, baseCell.get(a.base_id)])),
        };
    }

    async plan(body: unknown, user: AuthUser) {
        const { aircraftId, start, goal } = parse(planSchema, body);

        const map = await this.loadMap();
        const inside = ([r, c]: Cell) => r < map.rows && c < map.cols;
        if (!inside(start) || !inside(goal)) throw new BadRequestException('Cell is outside the map');

        if (map.noFly[start[0]][start[1]] || map.noFly[goal[0]][goal[1]]) throw new BadRequestException('Start or destination is in a no-fly zone');

        const aircraft = (await this.getAircraft()).find((a) => a.id === aircraftId);
        if (!aircraft) throw new NotFoundException('Aircraft not found');

        const wear = aircraft.wearPercent ?? 0;
        const rul = aircraft.rulPercent;
        const result = planRoute(map, start, goal, wear);

        let ready = true;
        let reason = 'Aircraft can complete the mission safely';
        if (!result.reached) { ready = false; reason = 'Destination is unreachable'; }
        else if (aircraft.readiness === 'GROUNDED') { ready = false; reason = 'Aircraft is grounded'; }
        else if (rul !== null && rul < 10) { ready = false; reason = 'Remaining useful life is below 10%'; }
        else if (wear + result.expectedWear >= 90) { ready = false; reason = 'Predicted wear would exceed the 90% limit'; }

        const expectedWear = Math.round(result.expectedWear * 10) / 10;
        const flightHours = Math.round(result.flightHours * 10) / 10;

        await this.prisma.route_plans.create({
            data: {
                item_id: aircraftId,
                user_id: user.id,
                map_id: map.mapId,
                algorithm: 'VALUE_ITERATION',
                start_row: start[0],
                start_col: start[1],
                dest_row: goal[0],
                dest_col: goal[1],
                path: result.path,
                expected_wear: expectedWear,
                flight_hours: flightHours,
                is_feasible: ready,
                reason,
            },
        });

        return { path: result.path, expectedWear, flightHours, ready, reason, iterations: result.iterations };
    }
}
