import FleetProvider from '../components/Dashboard/FleetProvider';
import AdminView from '../components/Dashboard/Admin/AdminView';
import UserView from '../components/Dashboard/User/UserView';
import { useUser } from '../contexts/UserContext';

export default function Dashboard() {
    const { user } = useUser();
    const isAdmin = user?.role === 'ADMIN';

    return (
        <FleetProvider withUsers={isAdmin}>
            {isAdmin ? <AdminView /> : <UserView />}
        </FleetProvider>
    );
}
