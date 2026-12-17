import { useState } from 'react';
import DashboardLayout from '../DashboardLayout';
import AlertsList from '../AlertsList';
import UsersTable from '../UsersTable';
import RoutePlanner from '../Route/RoutePlanner';
import AdminOverview from './AdminOverview';
import AdminFleet from './AdminFleet';
import { useFleet } from '../../../contexts/FleetContext';
import { adminNav } from '../../../lib/navigation';

export default function AdminView() {
    const { alerts } = useFleet();
    const [tab, setTab] = useState('overview');

    return (
        <DashboardLayout subtitle="System Administrator" nav={adminNav} active={tab} onSelect={setTab}>
            {tab === 'overview' && <AdminOverview />}
            {tab === 'aircraft' && <AdminFleet />}
            {tab === 'alerts' && <AlertsList alerts={alerts} />}
            {tab === 'users' && <UsersTable />}
            {tab === 'routes' && <RoutePlanner />}
        </DashboardLayout>
    );
}
