import type { ChangeEvent, Dispatch, ReactNode, SetStateAction } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from './auth';
import type {
    Aircraft, AircraftInput, AircraftModel, Alert, AlertStatus, Cell, ClosingStatus, MaintenanceRecord,
    ManagedUser, ModelInput, Readiness, RouteMap, RoutePlan, Severity, TrendPoint,
} from './fleet';

export type NavItem = {
    id: string;
    label: string;
    icon: LucideIcon;
};

export type DashboardLayoutProps = {
    subtitle: string;
    nav: NavItem[];
    active: string;
    onSelect: (id: string) => void;
    children: ReactNode;
};

export type NavButtonProps = {
    item: NavItem;
    active: boolean;
    onClick: () => void;
};

export type CardProps = {
    title?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
};

export type Tone = 'neutral' | 'good' | 'warn' | 'bad';

export type StatCardProps = {
    label: string;
    value: ReactNode;
    note?: string;
    tone?: Tone;
};

export type BadgeValue = Readiness | Severity | AlertStatus | 'ACTIVE' | 'DISABLED';

export type BadgeProps = {
    value: BadgeValue;
};

export type WearBarProps = {
    value: number;
};

export type IconButtonProps = {
    label: string;
    onClick: () => void;
    danger?: boolean;
    disabled?: boolean;
    children: ReactNode;
};

export type FieldChange = ChangeEvent<HTMLInputElement | HTMLSelectElement>;

export type TextFieldProps = {
    label: string;
    name: string;
    value: string | number;
    type?: string;
    onChange: (e: FieldChange) => void;
};

export type SelectFieldProps = {
    label: string;
    name: string;
    value: string | number;
    onChange: (e: FieldChange) => void;
    children: ReactNode;
};

export type InfoRowProps = {
    label: string;
    value: string;
};

export type AircraftCatalogProps = {
    editable?: boolean;
    onHistory?: (a: Aircraft) => void;
    onEdit?: (a: Aircraft) => void;
    action?: ReactNode;
};

export type AircraftFormProps = {
    initial?: Aircraft;
    onClose: () => void;
};

export type AlertsListProps = {
    alerts: Alert[];
    title?: string;
    showFilter?: boolean;
    actionable?: boolean;
};

export type AlertItemProps = {
    alert: Alert;
    actionable?: boolean;
};

export type AlertFilter = AlertStatus | 'ALL';

export type AlertFilterTabsProps = {
    value: AlertFilter;
    onChange: (value: AlertFilter) => void;
};

export type FleetProviderProps = {
    withUsers?: boolean;
    children: ReactNode;
};

export type FleetContextType = {
    aircraft: Aircraft[];
    models: AircraftModel[];
    alerts: Alert[];
    users: ManagedUser[];
    trend: TrendPoint[];
    records: MaintenanceRecord[];
    historyId: number;
    setHistoryId: (id: number) => void;
    loading: boolean;
    error: string;
    clearError: () => void;
    tailOf: (aircraftId: number) => string;
    isMine: (alert: Alert) => boolean;
    saveAircraft: (input: AircraftInput, id?: number) => Promise<boolean>;
    deleteAircraft: (a: Aircraft) => Promise<void>;
    createModel: (m: ModelInput) => Promise<boolean>;
    deleteModel: (m: AircraftModel) => Promise<void>;
    updateUser: (u: ManagedUser, data: { role?: Role; active?: boolean }) => Promise<void>;
    takeAlert: (a: Alert) => Promise<void>;
    closeAlert: (a: Alert, status: ClosingStatus, notes: string) => Promise<void>;
};

export type RouteContextType = {
    map: RouteMap | null;
    selected: Aircraft | undefined;
    selectAircraft: (id: number) => void;
    from: Cell | null;
    goal: Cell | null;
    deviation: Cell | null;
    picking: 'start' | 'goal';
    setPicking: Dispatch<SetStateAction<'start' | 'goal'>>;
    pickCell: (cell: Cell) => void;
    plan: RoutePlan | null;
    busy: boolean;
    error: string;
    planRoute: () => void;
    simulateDeviation: () => void;
    isNoFly: (cell: Cell) => boolean;
};

export type RouteProviderProps = {
    children: ReactNode;
};

export type MapCellProps = {
    row: number;
    col: number;
    wear: number;
    zoneStyle: string;
};

export type WearZone = {
    label: string;
    style: string;
};
