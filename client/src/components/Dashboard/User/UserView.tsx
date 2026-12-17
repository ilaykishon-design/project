import { useState } from 'react';
import DashboardLayout from '../DashboardLayout';
import AircraftCatalog from '../AircraftCatalog';
import AlertsList from '../AlertsList';
import MaintenanceHistory from '../MaintenanceHistory';
import RoutePlanner from '../Route/RoutePlanner';
import UserOverview from './UserOverview';
import { useFleet } from '../../../contexts/FleetContext';
import { userNav } from '../../../lib/navigation';

export default function UserView() {
    const { alerts, setHistoryId } = useFleet();
    const [tab, setTab] = useState('overview');

    return (
        <DashboardLayout subtitle="Maintenance Technician" nav={userNav} active={tab} onSelect={setTab}>
            {tab === 'overview' && <UserOverview />}
            {tab === 'calls' && <AlertsList actionable title="Service Calls" alerts={alerts} />}
            {tab === 'aircraft' && <AircraftCatalog onHistory={(a) => { setHistoryId(a.id); setTab('history'); }} />}
            {tab === 'history' && <MaintenanceHistory />}
            {tab === 'routes' && <RoutePlanner />}
        </DashboardLayout>
    );
}
