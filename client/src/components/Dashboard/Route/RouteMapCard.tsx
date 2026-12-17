import { useMemo } from 'react';
import Card from '../Card';
import MapCell from './MapCell';
import RouteLegend from './RouteLegend';
import { useRoute } from '../../../contexts/RouteContext';
import { zoneLimits, zoneOf } from '../../../lib/routeZones';

export default function RouteMapCard() {
    const { map, picking, setPicking } = useRoute();
    const limits = useMemo(() => (map ? zoneLimits(map) : [0, 0]), [map]);

    return (
        <Card title="Route map" className="xl:col-span-2">
            <div className="flex flex-wrap gap-2 mb-4 text-sm">
                <p className="text-gray-500 self-center">Click the map to set:</p>
                {(['start', 'goal'] as const).map((m) => (
                    <button key={m} onClick={() => setPicking(m)}
                        className={`px-2.5 py-1 rounded-md border cursor-pointer ${picking === m ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                        {m === 'start' ? 'Current position' : 'Destination'}
                    </button>
                ))}
                {map && <p className="ml-auto self-center text-xs text-gray-500">Season: {map.season.toLowerCase()}</p>}
            </div>

            {!map && <p className="text-gray-400 py-10 text-center">Loading map...</p>}

            {map && (
                <div className="grid gap-0.5 max-w-2xl" style={{ gridTemplateColumns: `repeat(${map.cols}, minmax(0, 1fr))` }}>
                    {map.wear.map((row, r) => row.map((wear, c) => (
                        <MapCell key={`${r}-${c}`} row={r} col={c} wear={wear} zoneStyle={zoneOf(wear, limits).style} />
                    )))}
                </div>
            )}

            <RouteLegend />
        </Card>
    );
}
