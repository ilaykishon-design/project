import FleetProvider from '../components/Dashboard/FleetProvider';
import AdminView from '../components/Dashboard/Admin/AdminView';

export default function AdminDashboard() {
    return (
        <FleetProvider withUsers>
            <AdminView />
        </FleetProvider>
    );
}
