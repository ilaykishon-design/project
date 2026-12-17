import { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, History } from 'lucide-react';
import Card from './Card';
import Badge from './Badge';
import WearBar from './WearBar';
import IconButton from './IconButton';
import { useFleet } from '../../contexts/FleetContext';
import type { Readiness } from '../../types/fleet';
import type { AircraftCatalogProps } from '../../types/dashboard';

const inputClass = 'px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 bg-white text-sm';

export default function AircraftCatalog({ editable = false, onHistory, onEdit, action }: AircraftCatalogProps) {
    const { aircraft, models, deleteAircraft } = useFleet();
    const [query, setQuery] = useState('');
    const [modelId, setModelId] = useState(0);
    const [readiness, setReadiness] = useState<Readiness | ''>('');
    const [base, setBase] = useState('');
    const bases = useMemo(() => [...new Set(aircraft.map((a) => a.baseName))].sort(), [aircraft]);

    const modelName = (id: number) => models.find((m) => m.id === id)?.name ?? '—';

    const rows = useMemo(() => aircraft.filter((a) =>
        (!query || a.tailNumber.toLowerCase().includes(query.toLowerCase()) || a.serialNumber.toLowerCase().includes(query.toLowerCase())) &&
        (!modelId || a.modelId === modelId) &&
        (!readiness || a.readiness === readiness) &&
        (!base || a.baseName === base)
    ), [aircraft, query, modelId, readiness, base]);

    return (
        <Card title="Aircraft Catalog" action={action}>
            <div className="flex flex-wrap gap-2 mb-4">
                <div className="relative flex-1 min-w-48">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tail or serial number" className={`${inputClass} w-full pl-9`} />
                </div>
                <select value={modelId} onChange={(e) => setModelId(Number(e.target.value))} className={inputClass}>
                    <option value={0}>All models</option>
                    {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <select value={base} onChange={(e) => setBase(e.target.value)} className={inputClass}>
                    <option value="">All bases</option>
                    {bases.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select value={readiness} onChange={(e) => setReadiness(e.target.value as Readiness | '')} className={inputClass}>
                    <option value="">All statuses</option>
                    <option value="READY">Ready</option>
                    <option value="LIMITED">Limited</option>
                    <option value="GROUNDED">Grounded</option>
                </select>
            </div>

            <div className="overflow-x-auto -mx-5 px-5">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                            <th className="py-2 pr-4 font-normal">Tail #</th>
                            <th className="py-2 pr-4 font-normal">Model / Series</th>
                            <th className="py-2 pr-4 font-normal">Base</th>
                            <th className="py-2 pr-4 font-normal">Engine hrs</th>
                            <th className="py-2 pr-4 font-normal">Flights</th>
                            <th className="py-2 pr-4 font-normal">Wear</th>
                            <th className="py-2 pr-4 font-normal">RUL (%)</th>
                            <th className="py-2 pr-4 font-normal">Anomaly</th>
                            <th className="py-2 pr-4 font-normal">Status</th>
                            <th className="py-2" />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((a) => (
                            <tr key={a.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                                <td className="py-2.5 pr-4 font-medium whitespace-nowrap">{a.tailNumber}</td>
                                <td className="py-2.5 pr-4 text-gray-700"><p>{modelName(a.modelId)}</p><p className="text-xs text-gray-400">{a.seriesCode}</p></td>
                                <td className="py-2.5 pr-4 text-gray-700">{a.baseName}</td>
                                <td className="py-2.5 pr-4 tabular-nums">{a.engineHours.toLocaleString()}</td>
                                <td className="py-2.5 pr-4 tabular-nums">{a.flightCount.toLocaleString()}</td>
                                <td className="py-2.5 pr-4">{a.wearPercent === null ? <p className="text-gray-400">normal</p> : <WearBar value={a.wearPercent} />}</td>
                                <td className="py-2.5 pr-4 tabular-nums">{a.rulPercent === null ? '—' : `${a.rulPercent}%`}</td>
                                <td className={`py-2.5 pr-4 tabular-nums ${a.anomalyScore >= 0.5 ? 'text-red-600 font-medium' : 'text-gray-600'}`}>{a.anomalyScore.toFixed(2)}</td>
                                <td className="py-2.5 pr-4"><Badge value={a.readiness} /></td>
                                <td className="py-2.5">
                                    <div className="flex justify-end gap-1 text-gray-400">
                                        {onHistory && <IconButton label="Maintenance history" onClick={() => onHistory(a)}><History size={16} /></IconButton>}
                                        {editable && onEdit && <IconButton label="Edit" onClick={() => onEdit(a)}><Pencil size={16} /></IconButton>}
                                        {editable && <IconButton label="Delete" danger onClick={() => deleteAircraft(a)}><Trash2 size={16} /></IconButton>}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr><td colSpan={10} className="py-8 text-center text-gray-400">No aircraft match the filters</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
