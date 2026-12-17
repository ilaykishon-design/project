import type { Role } from './auth';

export type Readiness = 'READY' | 'LIMITED' | 'GROUNDED';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED';
export type AlertKind = 'ANOMALY' | 'WEAR' | 'MAINTENANCE';
export type TechLevel = 'A' | 'B';

export type AircraftModel = {
    id: number;
    name: string;
    manufacturer: string;
    type: string;
};

export type Aircraft = {
    id: number;
    tailNumber: string;
    modelId: number;
    seriesCode: string;
    baseName: string;
    serialNumber: string;
    engineHours: number;
    flightCount: number;
    lastMaintenance: string;
    wearPercent: number | null;
    rulPercent: number | null;
    anomalyScore: number;
    readiness: Readiness;
};

export type Alert = {
    id: number;
    aircraftId: number;
    component: string;
    kind: AlertKind;
    severity: Severity;
    anomalyScore: number;
    wearPercent: number;
    rulPercent: number;
    recommendation: string;
    location: string;
    createdAt: string;
    status: AlertStatus;
    assignedToId?: number;
    assignedTo?: string;
    notes?: string;
    feedbackCorrect?: boolean;
};

export type MaintenanceRecord = {
    id: number;
    aircraftId: number;
    date: string;
    technician: string;
    component: string;
    action: string;
    level: TechLevel;
};

export type ManagedUser = {
    id: number;
    name: string;
    email: string;
    role: Role;
    techLevel?: TechLevel;
    active: boolean;
};

export type Cell = [row: number, col: number];

export type RoutePlan = {
    path: Cell[];
    expectedWear: number;
    flightHours: number;
    ready: boolean;
    reason: string;
    iterations?: number;
};

export type TrendPoint = {
    month: string;
    wear: number;
    alerts: number;
};

export type RouteMap = {
    season: string;
    rows: number;
    cols: number;
    wear: number[][];
    noFly: boolean[][];
    bases: { name: string; cell: Cell }[];
    aircraftBase: Record<string, Cell>;
};

export type AircraftInput = {
    tailNumber: string;
    serialNumber: string;
    modelId: number;
    seriesCode: string;
    baseName: string;
    readiness: Readiness;
    engineHours: number;
    flightCount: number;
};

export type ModelInput = {
    name: string;
    manufacturer: string;
    type: string;
};

export type ClosingStatus = 'RESOLVED' | 'DISMISSED';
