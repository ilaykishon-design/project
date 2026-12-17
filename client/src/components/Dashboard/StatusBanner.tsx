import { LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { useFleet } from '../../contexts/FleetContext';

export default function StatusBanner() {
    const { loading, error, clearError } = useFleet();

    if (error)
        return (
            <div role="alert" className="flex items-center gap-2 mb-5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                <TriangleAlert size={16} className="shrink-0" />
                <p className="flex-1">{error}</p>
                <button onClick={clearError} aria-label="Dismiss" className="cursor-pointer"><X size={16} /></button>
            </div>
        );

    if (loading)
        return (
            <div className="flex items-center gap-2 mb-5 text-sm text-gray-500">
                <LoaderCircle size={16} className="animate-spin" /> Loading data from the server...
            </div>
        );

    return null;
}
