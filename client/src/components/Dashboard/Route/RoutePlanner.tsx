import RouteProvider from './RouteProvider';
import RouteMapCard from './RouteMapCard';
import MissionCard from './MissionCard';

export default function RoutePlanner() {
    return (
        <RouteProvider>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <RouteMapCard />
                <MissionCard />
            </div>
        </RouteProvider>
    );
}
