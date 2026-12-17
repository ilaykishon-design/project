import Card from './Card';
import { useFleet } from '../../contexts/FleetContext';

export default function WearTrendChart() {
    const { trend } = useFleet();
    const max = Math.max(...trend.map((d) => d.wear), 1);

    return (
        <Card title="Monthly trend" className="xl:col-span-2">
            <div className="flex items-end gap-4 h-40 border-b border-gray-200">
                {trend.map((d) => (
                    <div key={d.month} title={`${d.alerts} alerts`} className="flex-1 max-w-12 flex flex-col items-center justify-end h-full gap-1">
                        <p className="text-xs tabular-nums text-gray-600">{d.wear}%</p>
                        <div className="w-full bg-blue-600" style={{ height: `${(d.wear / max) * 80}%` }} />
                    </div>
                ))}
            </div>
            <div className="flex gap-4 mt-1">
                {trend.map((d) => (
                    <div key={d.month} className="flex-1 max-w-12 text-center">
                        <p className="text-xs text-gray-500">{d.month}</p>
                        <p className="text-[11px] text-gray-400 tabular-nums">{d.alerts} alerts</p>
                    </div>
                ))}
            </div>
            <p className="text-xs text-gray-400 mt-4">Average predicted wear of flagged aircraft per month.</p>
        </Card>
    );
}
