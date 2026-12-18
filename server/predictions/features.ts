export type FlightRow = {
    item_id: number;
    flight_date: Date;
    flight_hours: number;
    load_factor: number;
    wear_zone_avg: number;
    egt_c: number;
    vibration_ips: number;
    oil_pressure_psi: number;
};

export type LogRow = {
    item_id: number;
    component_id: number | null;
    performed_at: Date;
    corrective: boolean;
    interval: number;
};

export type ItemRow = {
    item_id: number;
    engine_hours: number;
    allowed_hours: number;
};

export type ComponentRow = {
    component_id: number;
    item_id: number;
    component_name: string;
};

export type InspectionRow = {
    item_id: number;
    component_id: number;
    inspected_at: Date;
    engine_hours_at: number;
    wear_percent: number;
};

type WearLabel = {
    item_id: number;
    component_id: number;
    at: Date;
    wear: number;
    rul: number;
};

export type ComponentSample = {
    item_id: number;
    component_id: number;
    component: string;
    features: number[];
    previous_features: number[];
    component_features: number[];
};

export const COMPONENT_FEATURE_NAMES = [
    'engine_hours',
    'allowed_hours_used',
    'hours_since_component_reset',
    'hours_since_level_b',
    'hours_since_overhaul',
] as const;

export const FEATURE_NAMES = [
    'hours_since_maintenance',
    'flights_30d',
    'avg_flight_hours_30d',
    'avg_load_last5',
    'avg_wear_zone_last5',
    'avg_egt_last5',
    'avg_vibration_last5',
    'avg_oil_pressure_last5',
    'day_of_year_sin',
    'day_of_year_cos',
] as const;

const DAY = 86_400_000;
const WINDOW = 30 * DAY;
const FAULT_LEAD = 20 * DAY;
const RECENT_FLIGHTS = 5;
const PREVIOUS_WINDOW = 15 * DAY;

function groupBy<T>(rows: T[], key: (row: T) => number) {
    const groups = new Map<number, T[]>();
    for (const row of rows) {
        const k = key(row);
        if (!groups.has(k)) groups.set(k, []);

        groups.get(k)!.push(row);
    }
    return groups;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function dayOfYear(at: Date) {
    const angle = (2 * Math.PI * (at.getTime() - Date.UTC(at.getUTCFullYear(), 0, 1))) / (365 * DAY);
    return [Math.sin(angle), Math.cos(angle)];
}

function hoursSince(t: number, flights: FlightRow[], logs: LogRow[], match: (l: LogRow) => boolean) {
    const last = Math.max(0, ...logs.filter((l) => match(l) && l.performed_at.getTime() <= t).map((l) => l.performed_at.getTime()));
    return sum(flights.filter((f) => f.flight_date.getTime() > last && f.flight_date.getTime() <= t).map((f) => f.flight_hours));
}

export function featuresAt(at: Date, flights: FlightRow[], logs: LogRow[]) {
    const t = at.getTime();
    const past = flights.filter((f) => f.flight_date.getTime() <= t).sort((a, b) => a.flight_date.getTime() - b.flight_date.getTime());
    const recent = past.filter((f) => f.flight_date.getTime() > t - WINDOW);
    const last = past.slice(-RECENT_FLIGHTS);

    return [
        hoursSince(t, flights, logs, (l) => !l.corrective),
        recent.length,
        mean(recent.map((f) => f.flight_hours)),
        mean(last.map((f) => f.load_factor)),
        mean(last.map((f) => f.wear_zone_avg)),
        mean(last.map((f) => f.egt_c)),
        mean(last.map((f) => f.vibration_ips)),
        mean(last.map((f) => f.oil_pressure_psi)),
        ...dayOfYear(at),
    ];
}

const HEALTHY_MAX_WEAR = 60;
const WEAR_LOOKBACK = 120 * DAY;

function maxRecentWear(t: number, inspections: InspectionRow[]) {
    const recent = inspections.filter((i) => i.inspected_at.getTime() <= t && i.inspected_at.getTime() > t - WEAR_LOOKBACK);
    return Math.max(0, ...recent.map((i) => i.wear_percent));
}

export function previousFeaturesAt(at: Date, flights: FlightRow[], logs: LogRow[]) {
    return featuresAt(new Date(at.getTime() - PREVIOUS_WINDOW), flights, logs);
}

export function buildWindows(flights: FlightRow[], logs: LogRow[], inspections: InspectionRow[], stepDays = 15) {
    const flightsByItem = groupBy(flights, (f) => f.item_id);
    const logsByItem = groupBy(logs, (l) => l.item_id);
    const inspectionsByItem = groupBy(inspections, (i) => i.item_id);
    const healthy: number[][] = [];
    const healthyPrevious: number[][] = [];
    const faulty: number[][] = [];
    const faultyPrevious: number[][] = [];

    for (const [itemId, itemFlights] of flightsByItem) {
        const itemLogs = logsByItem.get(itemId) ?? [];
        const itemInspections = inspectionsByItem.get(itemId) ?? [];
        const faults = itemLogs.filter((l) => l.corrective).map((l) => l.performed_at.getTime());
        const first = Math.min(...itemFlights.map((f) => f.flight_date.getTime())) + 2 * WINDOW;
        const last = Math.max(...itemFlights.map((f) => f.flight_date.getTime()));

        for (let t = first; t <= last; t += stepDays * DAY) {
            const current = featuresAt(new Date(t), itemFlights, itemLogs);
            const previous = previousFeaturesAt(new Date(t), itemFlights, itemLogs);
            const beforeFault = faults.some((d) => d > t && d <= t + FAULT_LEAD);
            const nearFault = faults.some((d) => d > t - WINDOW && d <= t + WINDOW);

            if (beforeFault) {
                faulty.push(current);
                faultyPrevious.push(previous);
            } else if (!nearFault && maxRecentWear(t, itemInspections) < HEALTHY_MAX_WEAR) {
                healthy.push(current);
                healthyPrevious.push(previous);
            }
        }
    }

    return { healthy, healthyPrevious, faulty, faultyPrevious };
}

const MIN_WEAR_RATE = 0.005;

function slope(points: InspectionRow[]) {
    const mx = mean(points.map((p) => p.engine_hours_at));
    const my = mean(points.map((p) => p.wear_percent));
    const sxx = sum(points.map((p) => (p.engine_hours_at - mx) ** 2));
    return sxx > 0 ? sum(points.map((p) => (p.engine_hours_at - mx) * (p.wear_percent - my))) / sxx : null;
}

const isFullReset = (componentId: number) => (l: LogRow) => l.interval >= 1000 || (l.corrective && l.component_id === componentId);

export function wearLabels(inspections: InspectionRow[], flights: FlightRow[], logs: LogRow[]): WearLabel[] {
    const flightsByItem = groupBy(flights, (f) => f.item_id);
    const logsByItem = groupBy(logs, (l) => l.item_id);
    const labels: WearLabel[] = [];

    for (const rows of groupBy(inspections, (i) => i.component_id).values()) {
        rows.sort((a, b) => a.inspected_at.getTime() - b.inspected_at.getTime());
        const itemFlights = flightsByItem.get(rows[0].item_id) ?? [];
        const itemLogs = logsByItem.get(rows[0].item_id) ?? [];
        const resets = itemLogs.filter((l) => l.corrective ? l.component_id === rows[0].component_id : true).map((l) => l.performed_at.getTime());
        let rate: number | null = null;

        for (const row of rows) {
            const t = row.inspected_at.getTime();
            const lastReset = Math.max(0, ...resets.filter((r) => r <= t));
            const window = rows.filter((r) => r.inspected_at.getTime() > lastReset && r.inspected_at.getTime() <= t);
            const fitted = window.length >= 2 ? slope(window) : null;
            if (fitted !== null && fitted > 0) rate = fitted;

            if (rate === null) continue;

            const hoursLeft = (100 - row.wear_percent) / Math.max(rate, MIN_WEAR_RATE);
            const used = hoursSince(t, itemFlights, itemLogs, isFullReset(row.component_id));
            labels.push({
                item_id: row.item_id,
                component_id: row.component_id,
                at: row.inspected_at,
                wear: row.wear_percent,
                rul: (100 * hoursLeft) / (hoursLeft + Math.max(used, 1)),
            });
        }
    }
    return labels;
}

export function componentSampleAt(at: Date, item: ItemRow, component: ComponentRow, flights: FlightRow[], logs: LogRow[]): ComponentSample {
    const t = at.getTime();
    const engineHours = item.engine_hours - sum(flights.filter((f) => f.flight_date.getTime() > t).map((f) => f.flight_hours));
    const overhaul = (l: LogRow) => l.interval >= 1000;

    return {
        item_id: item.item_id,
        component_id: component.component_id,
        component: component.component_name,
        features: featuresAt(at, flights, logs),
        previous_features: previousFeaturesAt(at, flights, logs),
        component_features: [
            engineHours,
            item.allowed_hours ? engineHours / item.allowed_hours : 0,
            hoursSince(t, flights, logs, isFullReset(component.component_id)),
            hoursSince(t, flights, logs, (l) => l.interval >= 300),
            hoursSince(t, flights, logs, overhaul),
        ],
    };
}

export function buildLabeled(items: ItemRow[], components: ComponentRow[], flights: FlightRow[], logs: LogRow[], inspections: InspectionRow[]) {
    const labels = wearLabels(inspections, flights, logs);
    const flightsByItem = groupBy(flights, (f) => f.item_id);
    const logsByItem = groupBy(logs, (l) => l.item_id);
    const itemsById = new Map(items.map((i) => [i.item_id, i]));
    const componentsById = new Map(components.map((c) => [c.component_id, c]));

    const known = labels.filter((l) => itemsById.has(l.item_id) && componentsById.has(l.component_id));

    return known.map((l) => {
        const sample = componentSampleAt(l.at, itemsById.get(l.item_id)!, componentsById.get(l.component_id)!, flightsByItem.get(l.item_id) ?? [], logsByItem.get(l.item_id) ?? []);
        return { ...sample, wear: l.wear, rul: l.rul };
    });
}
