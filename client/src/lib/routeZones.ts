import type { RouteMap } from '../types/fleet';
import type { WearZone } from '../types/dashboard';

export const wearZones: WearZone[] = [
    { label: 'Low wear', style: 'bg-gray-50' },
    { label: 'Moderate wear', style: 'bg-blue-100' },
    { label: 'High wear', style: 'bg-blue-300' },
];

export const noFlyStyle = 'bg-gray-800';

export function zoneLimits(map: RouteMap) {
    const values = map.wear.flatMap((row, r) => row.filter((_, c) => !map.noFly[r][c])).sort((a, b) => a - b);
    const at = (q: number) => values[Math.floor(q * (values.length - 1))] ?? 0;
    return [at(1 / 3), at(2 / 3)];
}

export function zoneOf(wear: number, limits: number[]) {
    return wearZones[wear < limits[0] ? 0 : wear < limits[1] ? 1 : 2];
}
