import { useState } from 'react';
import { Plus } from 'lucide-react';
import AircraftCatalog from '../AircraftCatalog';
import AircraftForm from '../AircraftForm';
import ModelsCard from '../ModelsCard';
import MaintenanceHistory from '../MaintenanceHistory';
import { useFleet } from '../../../contexts/FleetContext';
import type { Aircraft } from '../../../types/fleet';

export default function AdminFleet() {
    const { setHistoryId } = useFleet();
    const [editing, setEditing] = useState<Aircraft | 'new' | null>(null);

    return (
        <div className="flex flex-col gap-5">
            <AircraftCatalog
                editable
                onHistory={(a) => setHistoryId(a.id)}
                onEdit={setEditing}
                action={
                    <button onClick={() => setEditing('new')}
                        className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-1.5 px-3 rounded-md cursor-pointer">
                        <Plus size={16} /> Add aircraft
                    </button>
                } />
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <ModelsCard />
                <MaintenanceHistory />
            </div>
            {editing && <AircraftForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
        </div>
    );
}
