import { useState } from 'react';
import Card from './Card';
import AlertItem from './AlertItem';
import AlertFilterTabs from './AlertFilterTabs';
import type { Severity } from '../../types/fleet';
import type { AlertFilter, AlertsListProps } from '../../types/dashboard';

const order: Record<Severity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function AlertsList({ alerts, title = 'Anomaly & Wear Alerts', showFilter = true, actionable = false }: AlertsListProps) {
    const [filter, setFilter] = useState<AlertFilter>('ALL');

    const rows = alerts.filter((a) => filter === 'ALL' || a.status === filter).sort((a, b) => order[a.severity] - order[b.severity]);

    return (
        <Card title={`${title} (${rows.length})`} action={showFilter && <AlertFilterTabs value={filter} onChange={setFilter} />}>
            <div className="-my-5 divide-y divide-gray-100">
                {rows.map((a) => <AlertItem key={a.id} alert={a} actionable={actionable} />)}
                {rows.length === 0 && <p className="text-sm text-gray-400 py-6">Nothing here right now.</p>}
            </div>
        </Card>
    );
}
