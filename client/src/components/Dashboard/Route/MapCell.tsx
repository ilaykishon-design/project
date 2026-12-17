import { useRoute } from '../../../contexts/RouteContext';
import { noFlyStyle } from '../../../lib/routeZones';
import type { Cell } from '../../../types/fleet';
import type { MapCellProps } from '../../../types/dashboard';

const marker = 'relative z-10 w-full h-full rounded-sm text-white flex items-center justify-center';

export default function MapCell({ row, col, wear, zoneStyle }: MapCellProps) {
    const { map, plan, from, goal, deviation, pickCell, isNoFly } = useRoute();

    const is = (cell: Cell | null) => !!cell && cell[0] === row && cell[1] === col;
    const noFly = isNoFly([row, col]);
    const base = map?.bases.find((b) => is(b.cell));
    const onPath = plan?.path.some(([r, c]) => r === row && c === col);

    return (
        <button onClick={() => pickCell([row, col])}
            title={noFly ? 'No-fly zone' : `${base ? `${base.name} · ` : ''}wear x${wear.toFixed(2)}`}
            className={`aspect-square rounded-sm relative flex items-center justify-center text-[10px] font-bold ${noFly ? `${noFlyStyle} cursor-not-allowed` : `${zoneStyle} cursor-pointer hover:ring-2 hover:ring-blue-400`}`}>
            {base && <div className="absolute inset-1 rounded-sm border-2 border-blue-700" />}
            {onPath && <div className="absolute inset-1.5 rounded-full bg-amber-400/90" />}
            {is(from) && <div className={`${marker} bg-green-600`}>S</div>}
            {is(goal) && <div className={`${marker} bg-red-600`}>D</div>}
            {is(deviation) && <div className={`${marker} bg-orange-500`}>!</div>}
        </button>
    );
}
