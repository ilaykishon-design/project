import { useEffect, useState } from 'react';
import { RouteContext } from '../../../contexts/RouteContext';
import { useFleet } from '../../../contexts/FleetContext';
import { api } from '../../../lib/api';
import { getErrorMessage } from '../../../lib/auth';
import type { Cell, RouteMap, RoutePlan } from '../../../types/fleet';
import type { RouteContextType, RouteProviderProps } from '../../../types/dashboard';

export default function RouteProvider({ children }: RouteProviderProps) {
    const { aircraft } = useFleet();

    const [map, setMap] = useState<RouteMap | null>(null);
    const [aircraftId, setAircraftId] = useState(0);
    const [start, setStart] = useState<Cell | null>(null);
    const [goal, setGoal] = useState<Cell | null>(null);
    const [picking, setPicking] = useState<'start' | 'goal'>('goal');
    const [plan, setPlan] = useState<RoutePlan | null>(null);
    const [deviation, setDeviation] = useState<Cell | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        api.routeMap().then(setMap).catch((err) => setError(getErrorMessage(err)));
    }, []);

    const selectedId = aircraftId || aircraft[0]?.id || 0;
    const selected = aircraft.find((a) => a.id === selectedId);
    const home = map && selected ? map.aircraftBase[String(selected.id)] ?? null : null;
    const from = start ?? home;

    const isNoFly = ([r, c]: Cell) => !!map?.noFly[r]?.[c];

    const reset = () => {
        setPlan(null);
        setDeviation(null);
        setError('');
    };

    const request = async (origin: Cell) => {
        if (!selected || !goal) return;

        setBusy(true);
        setError('');
        try {
            setPlan(await api.planRoute(selected.id, origin, goal));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    const value: RouteContextType = {
        map,
        selected,
        from,
        goal,
        deviation,
        picking,
        setPicking,
        plan,
        busy,
        error,
        isNoFly,

        selectAircraft: (id) => {
            setAircraftId(id);
            setStart(null);
            reset();
        },

        pickCell: (cell) => {
            if (isNoFly(cell)) return;

            if (picking === 'start') setStart(cell);
            else setGoal(cell);

            reset();
        },

        planRoute: () => {
            if (!from) return;

            setDeviation(null);
            request(from);
        },

        simulateDeviation: () => {
            if (!plan || !map) return;

            const mid = plan.path[Math.floor(plan.path.length / 2)];
            const candidates: Cell[] = [[mid[0] - 2, mid[1]], [mid[0] + 2, mid[1]], [mid[0], mid[1] - 2], [mid[0], mid[1] + 2]];
            const options = candidates.filter(([r, c]) => r >= 0 && c >= 0 && r < map.rows && c < map.cols && !isNoFly([r, c]));
            if (options.length === 0) return;

            const pos = options[Math.floor(Math.random() * options.length)];
            setDeviation(pos);
            request(pos);
        },
    };

    return <RouteContext.Provider value={value}>{children}</RouteContext.Provider>;
}
