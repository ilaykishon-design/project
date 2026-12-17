import { noFlyStyle, wearZones } from '../../../lib/routeZones';

export default function RouteLegend() {
    return (
        <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-600">
            {wearZones.map((z) => (
                <div key={z.label} className="flex items-center gap-1.5"><div className={`w-3 h-3 rounded ${z.style} border border-gray-200`} />{z.label}</div>
            ))}
            <div className="flex items-center gap-1.5"><div className={`w-3 h-3 rounded ${noFlyStyle}`} />No-fly zone</div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded border-2 border-blue-700" />Base</div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-amber-400" />Planned route</div>
        </div>
    );
}
