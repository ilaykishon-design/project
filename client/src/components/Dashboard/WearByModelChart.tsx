import Card from './Card';
import { useFleet } from '../../contexts/FleetContext';
import { averageWear } from '../../lib/wear';

export default function WearByModelChart() {
    const { aircraft, models } = useFleet();

    const rows = models.map((m) => {
        const group = aircraft.filter((a) => a.modelId === m.id);
        return { name: m.name, count: group.length, ...averageWear(group) };
    }).sort((a, b) => b.avg - a.avg);

    return (
        <Card title="Wear by model" className="xl:col-span-3">
            <table className="w-full text-sm">
                <thead>
                    <tr className="text-left text-xs text-gray-500">
                        <th className="pb-2 font-normal">Model</th>
                        <th className="pb-2 font-normal text-right">Aircraft</th>
                        <th className="pb-2 font-normal text-right">Flagged</th>
                        <th className="pb-2 pl-6 font-normal w-1/2">Average wear of flagged</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.name} className="border-t border-gray-100">
                            <td className="py-2">{r.name}</td>
                            <td className="py-2 text-right tabular-nums text-gray-600">{r.count}</td>
                            <td className="py-2 text-right tabular-nums text-gray-600">{r.assessed || '—'}</td>
                            <td className="py-2 pl-6">
                                {r.assessed ? (
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 h-1.5 bg-gray-100">
                                            <div className={`h-full ${r.avg >= 65 ? 'bg-red-500' : r.avg >= 45 ? 'bg-amber-500' : 'bg-gray-400'}`} style={{ width: `${r.avg}%` }} />
                                        </div>
                                        <p className="tabular-nums w-9 text-right">{r.avg}%</p>
                                    </div>
                                ) : <p className="text-gray-400">all normal</p>}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
}
