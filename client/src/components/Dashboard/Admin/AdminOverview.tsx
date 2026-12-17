import StatCard from '../StatCard';
import AlertsList from '../AlertsList';
import WearTrendChart from '../WearTrendChart';
import WearByModelChart from '../WearByModelChart';
import { useFleet } from '../../../contexts/FleetContext';
import { averageWear } from '../../../lib/wear';

export default function AdminOverview() {
    const { aircraft, alerts } = useFleet();

    const active = alerts.filter((a) => a.status === 'OPEN' || a.status === 'IN_PROGRESS');
    const wear = averageWear(aircraft);
    const ready = aircraft.filter((a) => a.readiness === 'READY').length;

    return (
        <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <StatCard label="Total aircraft" value={aircraft.length} />
                <StatCard label="Mission ready" value={ready} note={`${aircraft.length - ready} not ready`} tone="good" />
                <StatCard label="Average wear" value={`${wear.avg}%`} note={`across ${wear.assessed} flagged aircraft`} tone={wear.avg >= 50 ? 'warn' : 'neutral'} />
                <StatCard label="Open alerts" value={active.length} tone={active.length ? 'bad' : 'neutral'} />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
                <WearByModelChart />
                <WearTrendChart />
            </div>
            <AlertsList showFilter={false} title="Needs attention" alerts={active.slice(0, 20)} />
        </div>
    );
}
