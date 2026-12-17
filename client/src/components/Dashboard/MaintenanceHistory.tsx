import Card from './Card';
import { useFleet } from '../../contexts/FleetContext';

export default function MaintenanceHistory() {
    const { aircraft, records, historyId, setHistoryId } = useFleet();

    const rows = records.filter((r) => r.aircraftId === historyId).sort((a, b) => b.date.localeCompare(a.date));

    return (
        <Card title="Maintenance history" action={
            <select value={historyId} onChange={(e) => setHistoryId(Number(e.target.value))}
                className="px-2 py-1 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:border-blue-500">
                {aircraft.map((a) => <option key={a.id} value={a.id}>{a.tailNumber}</option>)}
            </select>
        }>
            <ol className="divide-y divide-gray-100 -my-2">
                {rows.map((r) => (
                    <li key={r.id} className="py-2.5 grid grid-cols-[6.5rem_1fr] gap-3 text-sm">
                        <p className="text-gray-500 tabular-nums">{r.date}</p>
                        <div>
                            <p><b className="font-medium">{r.component}</b> · {r.action}</p>
                            <p className="text-xs text-gray-500">Level {r.level} · {r.technician}</p>
                        </div>
                    </li>
                ))}
                {rows.length === 0 && <li className="py-4 text-sm text-gray-400">No maintenance records for this aircraft</li>}
            </ol>
        </Card>
    );
}
