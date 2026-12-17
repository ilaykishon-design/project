import FleetProvider from '../components/Dashboard/FleetProvider';
import UserView from '../components/Dashboard/User/UserView';

export default function UserDashboard() {
    return (
        <FleetProvider>
            <UserView />
        </FleetProvider>
    );
}
