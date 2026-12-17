import { useState } from 'react';
import Badge from './Badge';
import { useFleet } from '../../contexts/FleetContext';
import type { AlertItemProps } from '../../types/dashboard';

const button = 'text-sm font-medium py-1.5 px-3 rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export default function AlertItem({ alert, actionable = false }: AlertItemProps) {
    const { tailOf, isMine, takeAlert, closeAlert } = useFleet();
    const [notes, setNotes] = useState('');

    const canTake = actionable && alert.status === 'OPEN';
    const canClose = actionable && alert.status === 'IN_PROGRESS' && isMine(alert);
    const closed = alert.status === 'RESOLVED' || alert.status === 'DISMISSED';

    return (
        <div className="py-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-semibold">{tailOf(alert.aircraftId)}</p>
                <p className="text-gray-700">{alert.component}</p>
                <p className="text-xs text-gray-400 lowercase">{alert.kind}</p>
                <div className="ml-auto flex gap-4"><Badge value={alert.severity} /><Badge value={alert.status} /></div>
            </div>

            <p className="text-sm text-gray-600 mt-1">{alert.recommendation}</p>

            <p className="text-xs text-gray-500 mt-2 tabular-nums">
                Wear {alert.wearPercent}% · RUL {alert.rulPercent}% · anomaly {alert.anomalyScore.toFixed(2)}
                {alert.location !== '—' && ` · ${alert.location}`}
                {alert.assignedTo && ` · assigned to ${alert.assignedTo}`}
            </p>

            {alert.notes && closed && <p className="text-xs text-gray-500 mt-1 italic">“{alert.notes}”</p>}

            {canTake && (
                <button onClick={() => takeAlert(alert)} className={`${button} mt-3 border border-blue-600 text-blue-700 hover:bg-blue-600 hover:text-white`}>
                    Take this call
                </button>
            )}

            {canClose && (
                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                    <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did you do?"
                        className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500" />
                    <button disabled={!notes.trim()} onClick={() => closeAlert(alert, 'RESOLVED', notes.trim())} className={`${button} bg-gray-900 hover:bg-gray-700 text-white`}>
                        Fixed
                    </button>
                    <button disabled={!notes.trim()} onClick={() => closeAlert(alert, 'DISMISSED', notes.trim())}
                        title="Feedback to the model: no real fault was found"
                        className={`${button} border border-gray-300 hover:bg-gray-50 text-gray-700`}>
                        False alarm
                    </button>
                </div>
            )}
        </div>
    );
}
