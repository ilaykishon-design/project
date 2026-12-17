import type { Aircraft } from '../types/fleet';

export function averageWear(aircraft: Aircraft[]) {
    const assessed = aircraft.flatMap((a) => (a.wearPercent === null ? [] : [a.wearPercent]));
    return { assessed: assessed.length, avg: assessed.length ? Math.round(assessed.reduce((s, w) => s + w, 0) / assessed.length) : 0 };
}
