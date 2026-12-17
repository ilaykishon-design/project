import { Navigation, Shuffle, LoaderCircle } from 'lucide-react';
import Card from '../Card';
import PlanSummary from './PlanSummary';
import { useFleet } from '../../../contexts/FleetContext';
import { useRoute } from '../../../contexts/RouteContext';

export default function MissionCard() {
    const { aircraft } = useFleet();
    const { selected, selectAircraft, goal, from, plan, busy, error, planRoute, simulateDeviation } = useRoute();

    return (
        <Card title="Mission">
            <label className="block text-sm text-gray-600 mb-1">Aircraft</label>
            <select value={selected?.id ?? 0} onChange={(e) => selectAircraft(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white mb-4 focus:outline-none focus:border-blue-500">
                {aircraft.map((a) => <option key={a.id} value={a.id}>{a.tailNumber} · {a.wearPercent === null ? 'normal' : `wear ${a.wearPercent}% · RUL ${a.rulPercent}%`}</option>)}
            </select>

            {!goal && <p className="text-xs text-gray-500 mb-4">Pick a destination on the map. The route starts at the aircraft's base unless you set another position.</p>}

            <button onClick={planRoute} disabled={busy || !goal || !from}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium py-2 px-4 rounded-md cursor-pointer">
                {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Navigation size={16} />} Plan optimal route
            </button>

            <button onClick={simulateDeviation} disabled={!plan || busy}
                className="w-full mt-2 flex items-center justify-center gap-2 border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 text-sm py-2 px-4 rounded-md cursor-pointer">
                <Shuffle size={16} /> Simulate position deviation
            </button>

            {error && <p role="alert" className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}

            <PlanSummary />

            <p className="text-xs text-gray-400 mt-6">Planned on the server with Value Iteration over the seasonal wear map. Every plan is saved to the route history.</p>
        </Card>
    );
}
