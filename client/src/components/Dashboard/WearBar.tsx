import type { WearBarProps } from '../../types/dashboard';

export default function WearBar({ value }: WearBarProps) {
    const color = value >= 75 ? 'bg-red-500' : value >= 50 ? 'bg-amber-500' : 'bg-gray-400';

    return (
        <div className="flex items-center gap-2 min-w-28">
            <p className="text-sm tabular-nums w-9">{value}%</p>
            <div className="flex-1 h-1 bg-gray-100">
                <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
            </div>
        </div>
    );
}
