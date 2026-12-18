import { PrismaClient } from '../generated/prisma';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const PASSWORD_HASH = '$2b$10$3.xc2vXXqivgV.kfCEQ26exuABuM2nuItB4bhRqSlWdbLgM2pzFlC';
const AIRCRAFT_COUNT = 500;
const SIM_DAYS = 1095;
const INSPECT_EVERY = 15;
const GRID = 20;
const DAY_MS = 86_400_000;
const END = new Date(Date.UTC(2026, 11, 15));
const START = new Date(END.getTime() - SIM_DAYS * DAY_MS);

let state = 20261217;
function rand() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (a: number, b: number) => a + rand() * (b - a);
const int = (a: number, b: number) => Math.floor(between(a, b + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const round = (x: number, d = 2) => Number(x.toFixed(d));
const dayToDate = (day: number) => new Date(START.getTime() + day * DAY_MS + int(6, 20) * 3_600_000);

function weighted<T extends string>(options: [T, number][]): T {
    let r = rand() * options.reduce((s, [, w]) => s + w, 0);
    for (const [v, w] of options) {
        r -= w;
        if (r <= 0) return v;
    }
    return options[options.length - 1][0];
}

type SeasonName = 'WINTER' | 'SPRING' | 'SUMMER' | 'AUTUMN';
const SEASONS: SeasonName[] = ['WINTER', 'SPRING', 'SUMMER', 'AUTUMN'];
function seasonOf(d: Date): SeasonName {
    const m = d.getUTCMonth();
    if (m === 11 || m <= 1) return 'WINTER';

    if (m <= 4) return 'SPRING';

    if (m <= 7) return 'SUMMER';

    return 'AUTUMN';
}

type Weather = 'CLEAR' | 'WIND' | 'RAIN' | 'HEAT' | 'SAND' | 'STORM';
const WEATHER_BY_SEASON: Record<SeasonName, [Weather, number][]> = {
    WINTER: [['CLEAR', 0.45], ['WIND', 0.22], ['RAIN', 0.2], ['STORM', 0.13]],
    SPRING: [['CLEAR', 0.5], ['WIND', 0.2], ['SAND', 0.22], ['STORM', 0.08]],
    SUMMER: [['CLEAR', 0.5], ['HEAT', 0.35], ['SAND', 0.15]],
    AUTUMN: [['CLEAR', 0.55], ['WIND', 0.2], ['RAIN', 0.13], ['SAND', 0.12]],
};
const WEATHER_WEAR: Record<Weather, number> = { CLEAR: 1, WIND: 1.12, RAIN: 1.18, HEAT: 1.25, SAND: 1.5, STORM: 1.6 };

type Kind = 'ENGINE' | 'RADAR' | 'AVIONICS' | 'HYDRAULICS' | 'LANDING_GEAR' | 'GEARBOX' | 'ROTOR';
const KIND_PROFILE: Record<Kind, { rate: number; perCycle: number; load: number; env: number; fix: string; fixLevel: 'A' | 'B'; message: string }> = {
    ENGINE: { rate: 0.1, perCycle: 0.03, load: 1.2, env: 1.0, fix: 'Engine borescope inspection and blade repair', fixLevel: 'B', message: 'Borescope the hot section and check turbine blades' },
    RADAR: { rate: 0.045, perCycle: 0.01, load: 0.3, env: 0.5, fix: 'Radar T/R module replacement', fixLevel: 'B', message: 'Run radar BIT and replace degraded T/R modules' },
    AVIONICS: { rate: 0.035, perCycle: 0.01, load: 0.2, env: 0.8, fix: 'Mission computer LRU replacement', fixLevel: 'A', message: 'Replace the mission computer LRU and check cooling airflow' },
    HYDRAULICS: { rate: 0.07, perCycle: 0.04, load: 0.9, env: 0.6, fix: 'Hydraulic pump seal replacement', fixLevel: 'A', message: 'Check hydraulic pressure and replace pump seals' },
    LANDING_GEAR: { rate: 0.03, perCycle: 0.12, load: 0.7, env: 0.4, fix: 'Landing gear actuator overhaul', fixLevel: 'B', message: 'Inspect landing gear actuator and replace worn seals' },
    GEARBOX: { rate: 0.09, perCycle: 0.02, load: 1.0, env: 0.8, fix: 'Main gearbox oil change and chip detector inspection', fixLevel: 'A', message: 'Change gearbox oil and inspect the chip detector' },
    ROTOR: { rate: 0.08, perCycle: 0.02, load: 1.1, env: 1.1, fix: 'Rotor blade balancing and erosion repair', fixLevel: 'A', message: 'Balance rotor blades and repair leading-edge erosion' },
};

type SensorState = { kind: Kind; wear: number; faultActive: boolean };

const EGT_FAULT: Kind[] = ['ENGINE', 'GEARBOX'];
const VIBRATION_FAULT: Kind[] = ['ENGINE', 'GEARBOX', 'ROTOR', 'LANDING_GEAR'];
const OIL_FAULT: Kind[] = ['ENGINE', 'GEARBOX', 'HYDRAULICS'];
const SEASON_HEAT: Record<SeasonName, number> = { WINTER: -12, SPRING: 0, SUMMER: 18, AUTUMN: 4 };

function sensorReadings(comps: SensorState[], base: { egt: number; vib: number; oil: number }, load: number, zone: number, season: SeasonName) {
    const wearOf = (kinds: Kind[]) => Math.max(0, ...comps.filter((c) => kinds.includes(c.kind)).map((c) => c.wear));
    const faulty = (kinds: Kind[]) => comps.some((c) => c.faultActive && kinds.includes(c.kind));
    return {
        egt_c: round(base.egt + 110 * load + 12 * (zone - 1) + SEASON_HEAT[season] + 0.6 * wearOf(EGT_FAULT) + (faulty(EGT_FAULT) ? between(45, 75) : 0) + 9 * gauss(), 1),
        vibration_ips: round(clamp(base.vib + 0.22 * load + 0.05 * (zone - 1) + 0.004 * wearOf(VIBRATION_FAULT) + (faulty(VIBRATION_FAULT) ? between(0.35, 0.7) : 0) + 0.05 * gauss(), 0.05, 3), 3),
        oil_pressure_psi: round(clamp(base.oil - 7 * load - 0.06 * wearOf(OIL_FAULT) + (faulty(OIL_FAULT) ? -between(9, 15) : 0) + 1.6 * gauss(), 5, 120), 1),
    };
}

type FamilyName = 'Fighter' | 'Attack Helicopter' | 'Utility Helicopter' | 'Transport';
const FAMILY_PROFILE: Record<FamilyName, { pFly: number; hours: [number, number]; load: number; prefix: number; sensor: { egt: number; vib: number; oil: number } }> = {
    Fighter: { pFly: 0.32, hours: [0.8, 3.5], load: 0.65, prefix: 1000, sensor: { egt: 640, vib: 0.3, oil: 58 } },
    'Attack Helicopter': { pFly: 0.38, hours: [1, 3.8], load: 0.55, prefix: 7000, sensor: { egt: 560, vib: 0.55, oil: 72 } },
    'Utility Helicopter': { pFly: 0.4, hours: [1, 4.5], load: 0.5, prefix: 5000, sensor: { egt: 540, vib: 0.5, oil: 70 } },
    Transport: { pFly: 0.28, hours: [2, 9], load: 0.5, prefix: 3000, sensor: { egt: 600, vib: 0.25, oil: 64 } },
};

type ModelDef = {
    name: string;
    family: FamilyName;
    manufacturer: string;
    series: { code: string; allowedHours: number }[];
    components: [Kind, string, string][];
    share: number;
};

const MODELS: ModelDef[] = [
    {
        name: 'F-16I Sufa', family: 'Fighter', manufacturer: 'Lockheed Martin', share: 0.26,
        series: [{ code: 'F16I-BLK-52', allowedHours: 8000 }, { code: 'F16I-BLK-52+', allowedHours: 8000 }],
        components: [
            ['ENGINE', 'PW F100-PW-229', 'Engine bay'],
            ['RADAR', 'AN/APG-83 SABR', 'Nose radome'],
            ['AVIONICS', 'Avionics Gen-4 Mission Computer', 'Avionics bay'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'System A'],
            ['LANDING_GEAR', 'Main Landing Gear', 'Left main gear'],
        ],
    },
    {
        name: 'F-15I Raam', family: 'Fighter', manufacturer: 'Boeing', share: 0.14,
        series: [{ code: 'F15I-STD', allowedHours: 16000 }],
        components: [
            ['ENGINE', 'PW F100-PW-229', 'Engine #1'],
            ['ENGINE', 'PW F100-PW-229', 'Engine #2'],
            ['RADAR', 'EL/M-2052 AESA', 'Nose radome'],
            ['AVIONICS', 'Avionics Gen-4 Mission Computer', 'Avionics bay'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'Utility system'],
            ['LANDING_GEAR', 'Main Landing Gear', 'Right main gear'],
        ],
    },
    {
        name: 'F-16C Barak', family: 'Fighter', manufacturer: 'Lockheed Martin', share: 0.16,
        series: [{ code: 'F16C-BLK-40', allowedHours: 8000 }, { code: 'F16C-BLK-30', allowedHours: 8000 }],
        components: [
            ['ENGINE', 'GE F110-GE-129', 'Engine bay'],
            ['RADAR', 'EL/M-2052 AESA', 'Nose radome'],
            ['AVIONICS', 'Avionics Gen-4 Mission Computer', 'Avionics bay'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'System B'],
            ['LANDING_GEAR', 'Main Landing Gear', 'Left main gear'],
        ],
    },
    {
        name: 'AH-64D Saraf', family: 'Attack Helicopter', manufacturer: 'Boeing', share: 0.14,
        series: [{ code: 'AH64D-LB', allowedHours: 10000 }],
        components: [
            ['ENGINE', 'GE T700-GE-701D', 'Engine #1'],
            ['ENGINE', 'GE T700-GE-701D', 'Engine #2'],
            ['GEARBOX', 'Main Transmission', 'Main rotor mast'],
            ['ROTOR', 'Main Rotor Blades', 'Main rotor hub'],
            ['RADAR', 'AN/APG-78 Longbow', 'Mast-mounted radome'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'Primary system'],
        ],
    },
    {
        name: 'UH-60L Yanshuf', family: 'Utility Helicopter', manufacturer: 'Sikorsky', share: 0.18,
        series: [{ code: 'UH60L-STD', allowedHours: 10000 }, { code: 'UH60L-UPG', allowedHours: 10000 }],
        components: [
            ['ENGINE', 'GE T700-GE-701C', 'Engine #1'],
            ['ENGINE', 'GE T700-GE-701C', 'Engine #2'],
            ['GEARBOX', 'Main Transmission', 'Main rotor mast'],
            ['ROTOR', 'Main Rotor Blades', 'Main rotor hub'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'Primary system'],
        ],
    },
    {
        name: 'C-130J Shimshon', family: 'Transport', manufacturer: 'Lockheed Martin', share: 0.12,
        series: [{ code: 'C130J-30', allowedHours: 30000 }],
        components: [
            ['ENGINE', 'RR AE 2100D3', 'Engine #1'],
            ['ENGINE', 'RR AE 2100D3', 'Engine #2'],
            ['ENGINE', 'RR AE 2100D3', 'Engine #3'],
            ['ENGINE', 'RR AE 2100D3', 'Engine #4'],
            ['AVIONICS', 'Avionics Gen-4 Mission Computer', 'Flight deck'],
            ['HYDRAULICS', 'HydPump-3000PSI', 'Utility system'],
            ['LANDING_GEAR', 'Main Landing Gear', 'Right main gear'],
        ],
    },
];

const PERIODIC = [
    { name: 'Level A Periodic Inspection', level: 'A' as const, months: 3, hours: 100, reduce: 3, downtime: 1 },
    { name: 'Level B Preventive Maintenance & Seal Replacement', level: 'B' as const, months: 12, hours: 300, reduce: 18, downtime: 4 },
    { name: 'Level D Major Overhaul', level: 'B' as const, months: 36, hours: 1000, reduce: 100, downtime: 18 },
];

const BASES = [
    { name: 'Ramat David Airbase (AFB 1)', type: 'AIRBASE', row: 3, col: 9 },
    { name: 'Tel Nof Airbase (AFB 8)', type: 'AIRBASE', row: 8, col: 6 },
    { name: 'Palmachim Airbase (AFB 30)', type: 'AIRBASE', row: 8, col: 3 },
    { name: 'Hatzerim Airbase (AFB 6)', type: 'AIRBASE', row: 12, col: 7 },
    { name: 'Nevatim Airbase (AFB 28)', type: 'AIRBASE', row: 12, col: 10 },
    { name: 'Ramon Airbase (AFB 25)', type: 'AIRBASE', row: 16, col: 8 },
    { name: 'Northern Forward Operating Base', type: 'FORWARD', row: 1, col: 12 },
    { name: 'Southern Forward Operating Base', type: 'FORWARD', row: 19, col: 9 },
];

const FIRST = ['Noa', 'Yossi', 'Dana', 'Avi', 'Maya', 'Omer', 'Shira', 'Itay', 'Tamar', 'Eitan', 'Lior', 'Roni', 'Gal', 'Yael', 'Amit', 'Neta', 'Ido', 'Michal', 'Tomer', 'Hila', 'Nadav', 'Adi', 'Ariel', 'Keren'];
const LAST = ['Levi', 'Cohen', 'Mizrahi', 'Peretz', 'Biton', 'Friedman', 'Azulay', 'Shapira', 'Katz', 'Ben-David', 'Golan', 'Avraham', 'Dahan', 'Ohana', 'Barak', 'Segal'];

type Row = Record<string, unknown>;

async function insert(table: { createMany: (args: { data: never[] }) => Promise<unknown> }, rows: Row[], size = 2000) {
    for (let i = 0; i < rows.length; i += size) {
        await table.createMany({ data: rows.slice(i, i + size) as never[] });
    }
}

function buildGrid() {
    const hot = Array.from({ length: 7 }, () => ({ r: between(0, GRID), c: between(0, GRID), s: between(1.5, 3.5), a: between(0.6, 1.6) }));
    const noFly = [
        { r0: 4, r1: 6, c0: 14, c1: 17 },
        { r0: 14, r1: 15, c0: 2, c1: 4 },
        { r0: 9, r1: 10, c0: 15, c1: 16 },
    ];
    const isNoFly = (r: number, c: number) => noFly.some((z) => r >= z.r0 && r <= z.r1 && c >= z.c0 && c <= z.c1);
    const seasonal = (r: number, s: SeasonName) => {
        const north = 1 - r / (GRID - 1);
        if (s === 'WINTER') return 0.5 * north;

        if (s === 'SUMMER') return 0.5 * (1 - north);

        if (s === 'SPRING') return 0.35 * (1 - north);

        return 0.15;
    };
    const coef: Record<SeasonName, number[][]> = { WINTER: [], SPRING: [], SUMMER: [], AUTUMN: [] };
    for (const s of SEASONS) {
        coef[s] = Array.from({ length: GRID }, (_, r) => Array.from({ length: GRID }, (_, c) => {
            const h = hot.reduce((sum, z) => sum + z.a * Math.exp(-((r - z.r) ** 2 + (c - z.c) ** 2) / (2 * z.s ** 2)), 0);
            return round(clamp(1 + h + seasonal(r, s) + 0.08 * gauss(), 0.8, 3.5));
        }));
    }
    return { coef, isNoFly };
}

function baseZone(coef: number[][], row: number, col: number) {
    let sum = 0;
    let n = 0;
    for (let r = row - 4; r <= row + 4; r++) {
        for (let c = col - 4; c <= col + 4; c++) {
            if (r < 0 || c < 0 || r >= GRID || c >= GRID) continue;

            sum += coef[r][c];
            n++;
        }
    }
    return sum / n;
}

async function main() {
    await prisma.$executeRawUnsafe(
        'TRUNCATE "Route_plans", "Map_cells", "Grid_maps", "Maintenance_logs", "Model_predictions_cache", "Component_inspections", "Flights", "Components", "Inventory", "Maintain_actions", "Series", "Models", "Types", "Bases", "User" RESTART IDENTITY CASCADE'
    );

    const users: Row[] = [
        { id: 1, email: 'admin@airforce.mil', password: PASSWORD_HASH, name: 'Squadron Commander', role: 'ADMIN', active: true },
        { id: 2, email: 'ops.admin@airforce.mil', password: PASSWORD_HASH, name: 'Maintenance Officer', role: 'ADMIN', active: true },
        { id: 3, email: 'tech1@airforce.mil', password: PASSWORD_HASH, name: 'Line Technician A', role: 'USER', tech_level: 'A', active: true },
        { id: 4, email: 'tech2@airforce.mil', password: PASSWORD_HASH, name: 'Depot Technician B', role: 'USER', tech_level: 'B', active: true },
    ];
    for (let i = 3; i <= 30; i++) {
        const name = `${pick(FIRST)} ${pick(LAST)}`;
        users.push({
            id: users.length + 1,
            email: `tech${i}@airforce.mil`,
            password: PASSWORD_HASH,
            name,
            role: 'USER',
            tech_level: i % 3 === 0 ? 'B' : 'A',
            active: rand() > 0.07,
        });
    }
    const techs = { A: users.filter((u) => u.tech_level === 'A' && u.active).map((u) => u.id as number), B: users.filter((u) => u.tech_level === 'B' && u.active).map((u) => u.id as number) };
    const techFor = (level: 'A' | 'B') => pick(techs[level]);

    const { coef, isNoFly } = buildGrid();
    const bases = BASES.map((b, i) => ({ base_id: i + 1, base_name: b.name, location_type: b.type, grid_row: b.row, grid_col: b.col }));
    const zoneBySeason = bases.map((b) => Object.fromEntries(SEASONS.map((s) => [s, baseZone(coef[s], b.grid_row, b.grid_col)])) as Record<SeasonName, number>);

    const families = [...new Set(MODELS.map((m) => m.family))];
    const types = families.map((f, i) => ({ type_id: i + 1, type_name: f }));
    const models = MODELS.map((m, i) => ({ model_id: i + 1, type_id: families.indexOf(m.family) + 1, model_name: m.name, manufacturer: m.manufacturer }));

    const series: Row[] = [];
    const actions: Row[] = [];
    const seriesInfo: { id: number; model: ModelDef; allowedHours: number; periodic: number[]; corrective: Partial<Record<Kind, number>> }[] = [];
    MODELS.forEach((m, mi) => {
        for (const s of m.series) {
            const sid = series.length + 1;
            series.push({ series_id: sid, model_id: mi + 1, series_code: s.code });
            const periodic = PERIODIC.map((p) => {
                const id = actions.length + 1;
                actions.push({ action_id: id, series_id: sid, action_name: p.name, level: p.level, interval_months: p.months, interval_flight_hours: p.hours });
                return id;
            });
            const corrective: Partial<Record<Kind, number>> = {};
            for (const kind of new Set(m.components.map(([k]) => k))) {
                const id = actions.length + 1;
                const prof = KIND_PROFILE[kind];
                actions.push({ action_id: id, series_id: sid, action_name: prof.fix, level: prof.fixLevel, interval_months: 0, interval_flight_hours: 0 });
                corrective[kind] = id;
            }
            seriesInfo.push({ id: sid, model: m, allowedHours: s.allowedHours, periodic, corrective });
        }
    });

    const inventory: Row[] = [];
    const components: Row[] = [];
    const flights: Row[] = [];
    const inspections: Row[] = [];
    const logs: Row[] = [];
    const tailCounters: Record<string, number> = {};

    for (let i = 0; i < AIRCRAFT_COUNT; i++) {
        const model = weighted(MODELS.map((m) => [m.name, m.share] as [string, number]));
        const sInfo = pick(seriesInfo.filter((s) => s.model.name === model));
        const m = sInfo.model;
        const fam = FAMILY_PROFILE[m.family];
        const baseIdx = m.family === 'Transport' ? 4 : int(0, bases.length - 1);
        const itemId = i + 1;
        tailCounters[m.family] = (tailCounters[m.family] ?? 0) + 1;
        const tail = `4X-${fam.prefix + tailCounters[m.family]}`;
        const unitFactor = Math.exp(0.25 * gauss());

        let engineHours = round(between(150, sInfo.allowedHours * 0.55), 1);
        let flightCount = Math.round(engineHours / ((fam.hours[0] + fam.hours[1]) / 2));
        const manufactured = new Date(START.getTime() - int(3, 22) * 365 * DAY_MS);

        const comps = m.components.map(([kind, name, location], ci) => {
            const id = components.length + 1;
            const hsn = round(between(50, Math.min(engineHours, 2500)), 1);
            components.push({
                component_id: id, item_id: itemId, component_name: name, location,
                serial_number: `SN-${10000 + id}-${name.split(/[\s/-]/)[0].toUpperCase()}`,
                installed_at: new Date(START.getTime() - int(30, 900) * DAY_MS), hours_since_new: hsn,
            });
            const wear = clamp(between(5, 55), 0, 100);
            const factor = unitFactor * Math.exp(0.2 * gauss());
            return {
                id, kind, name, location, index: ci, wear, factor,
                hoursSinceNew: hsn,
                resetHours: engineHours - (wear - 5) / (KIND_PROFILE[kind].rate * factor),
                faultDay: rand() < 0.13 ? int(30, SIM_DAYS - 10) : -1,
                faultMult: between(2.5, 4.5),
                faultActive: false,
                pendingFix: -1,
            };
        });

        const lastDay = PERIODIC.map((p) => -int(0, p.months * 30));
        const hoursSince = PERIODIC.map((p) => between(0, p.hours * 0.9));
        let downtime = 0;

        const logFor = (day: number, actionId: number, level: 'A' | 'B', notes: string, componentId: number | null) => {
            logs.push({
                log_id: logs.length + 1, item_id: itemId, action_id: actionId, component_id: componentId,
                user_id: techFor(level), level, performed_at: dayToDate(day), engine_hours_at: round(engineHours, 1), notes,
            });
        };

        for (let day = 0; day < SIM_DAYS; day++) {
            const date = dayToDate(day);
            const season = seasonOf(date);

            for (const c of comps) {
                if (c.faultDay === day) c.faultActive = true;

                if (c.pendingFix === day) {
                    logFor(day, sInfo.corrective[c.kind]!, KIND_PROFILE[c.kind].fixLevel, `${KIND_PROFILE[c.kind].fix} completed on ${c.location}`, c.id);
                    c.wear = between(4, 15);
                    c.resetHours = engineHours;
                    c.faultActive = false;
                    c.faultDay = -1;
                    c.pendingFix = -1;
                    downtime = Math.max(downtime, int(1, 4));
                }
            }

            if (downtime > 0) {
                downtime--;
            } else if (rand() < fam.pFly * (season === 'WINTER' ? 0.85 : 1)) {
                const hours = round(between(fam.hours[0], fam.hours[1]), 1);
                const load = round(clamp(fam.load + 0.18 * gauss(), 0.05, 1), 2);
                const weather = weighted(WEATHER_BY_SEASON[season]);
                const zone = round(clamp(zoneBySeason[baseIdx][season] + 0.12 * gauss(), 0.8, 3.5), 2);
                const flight: Row = { flight_id: flights.length + 1, item_id: itemId, flight_date: date, flight_hours: hours, load_factor: load, weather, wear_zone_avg: zone };
                flights.push(flight);
                engineHours += hours;
                flightCount++;
                for (let p = 0; p < PERIODIC.length; p++) hoursSince[p] += hours;
                for (const c of comps) {
                    const prof = KIND_PROFILE[c.kind];
                    const env = Math.pow(WEATHER_WEAR[weather] * zone, prof.env);
                    const dw = (hours * prof.rate * (1 + prof.load * (load - 0.5)) * env + prof.perCycle) * c.factor * (c.faultActive ? c.faultMult : 1);
                    c.wear = clamp(c.wear + dw, 0, 100);
                    c.hoursSinceNew += hours;
                }
                Object.assign(flight, sensorReadings(comps, fam.sensor, load, zone, season));
            }

            for (let p = PERIODIC.length - 1; p >= 0; p--) {
                const rule = PERIODIC[p];
                if (day - lastDay[p] >= rule.months * 30 || hoursSince[p] >= rule.hours) {
                    logFor(day, sInfo.periodic[p], rule.level, `${rule.name} at ${round(engineHours, 0)} engine hours`, null);
                    for (const c of comps) {
                        c.wear = rule.reduce >= 100 ? between(3, 10) : clamp(c.wear - rule.reduce * between(0.6, 1.2), 2, 100);
                        if (rule.reduce >= 100) {
                            c.faultActive = false;
                            c.resetHours = engineHours;
                        }
                    }
                    for (let q = 0; q <= p; q++) {
                        lastDay[q] = day;
                        hoursSince[q] = 0;
                    }
                    downtime = Math.max(downtime, rule.downtime);
                    break;
                }
            }

            if (day % INSPECT_EVERY === INSPECT_EVERY - 1)
                for (const c of comps) {
                    inspections.push({
                        inspection_id: inspections.length + 1, item_id: itemId, component_id: c.id, inspected_at: date,
                        engine_hours_at: round(engineHours, 1), wear_percent: round(clamp(c.wear + 2.5 * gauss(), 0, 100)),
                    });
                    if (c.pendingFix < 0 && (c.faultActive || c.wear > 75)) c.pendingFix = day + int(1, 6);
                }
        }

        for (const c of comps) components[c.id - 1].hours_since_new = round(c.hoursSinceNew, 1);
        inventory.push({
            item_id: itemId, tail_number: tail, serial_number: `SN-AC-${10000 + itemId}`,
            series_id: sInfo.id, base_id: baseIdx + 1, manufactured_at: manufactured, engine_hours: round(engineHours, 1), flight_count: flightCount,
            allowed_hours: sInfo.allowedHours, readiness: 'READY', created_at: START,
        });
    }

    const mapCells: Row[] = [];
    for (const s of SEASONS) {
        for (let r = 0; r < GRID; r++) {
            for (let c = 0; c < GRID; c++) {
                mapCells.push({ cell_id: mapCells.length + 1, map_id: 1, row: r, col: c, season: s, wear_coefficient: coef[s][r][c], is_no_fly: isNoFly(r, c) });
            }
        }
    }

    await insert(prisma.user, users);
    await insert(prisma.types, types);
    await insert(prisma.models, models);
    await insert(prisma.series, series);
    await insert(prisma.bases, bases);
    await insert(prisma.maintain_actions, actions);
    await prisma.grid_maps.create({ data: { map_id: 1, map_name: 'Operational Area', rows: GRID, cols: GRID } });
    await insert(prisma.map_cells, mapCells);
    await insert(prisma.inventory, inventory);
    await insert(prisma.components, components);
    await insert(prisma.flights, flights);
    await insert(prisma.component_inspections, inspections);
    await insert(prisma.maintenance_logs, logs);

    const sequences: [string, string][] = [
        ['User', 'id'], ['Types', 'type_id'], ['Models', 'model_id'], ['Series', 'series_id'], ['Bases', 'base_id'],
        ['Maintain_actions', 'action_id'], ['Grid_maps', 'map_id'], ['Map_cells', 'cell_id'], ['Inventory', 'item_id'],
        ['Components', 'component_id'], ['Flights', 'flight_id'], ['Component_inspections', 'inspection_id'],
        ['Maintenance_logs', 'log_id'],
    ];
    for (const [table, column] of sequences) {
        await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${table}"', '${column}'), COALESCE((SELECT MAX("${column}") FROM "${table}"), 0) + 1, false)`);
    }

    console.table({
        users: users.length, types: types.length, models: models.length, series: series.length, bases: bases.length,
        maintain_actions: actions.length, map_cells: mapCells.length, inventory: inventory.length, components: components.length,
        flights: flights.length, component_inspections: inspections.length, maintenance_logs: logs.length,
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
        await pool.end();
    });
