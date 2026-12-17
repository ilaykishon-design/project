import StatCard from '../StatCard';
import AlertsList from '../AlertsList';
import { useFleet } from '../../../contexts/FleetContext';

export default function UserOverview() {
    const { aircraft, alerts, isMine } = useFleet();

    const myCalls = alerts.filter((a) => isMine(a) && a.status === 'IN_PROGRESS');
    const waiting = alerts.filter((a) => a.status === 'OPEN');
    const resolvedByMe = alerts.filter((a) => isMine(a) && a.status === 'RESOLVED').length;
    const ready = aircraft.filter((a) => a.readiness === 'READY').length;

    return (
        <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <StatCard label="Waiting for a technician" value={waiting.length} tone={waiting.length ? 'bad' : 'neutral'} />
                <StatCard label="On my plate" value={myCalls.length} />
                <StatCard label="Resolved by me" value={resolvedByMe} tone="good" />
                <StatCard label="Mission ready" value={ready} note={`of ${aircraft.length} aircraft`} />
            </div>
            <AlertsList actionable showFilter={false} title="My calls" alerts={myCalls} />
            <AlertsList actionable showFilter={false} title="Waiting for a technician" alerts={waiting.slice(0, 20)} />
        </div>
    );
}
