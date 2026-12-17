import { createContext, useContext } from 'react';
import type { FleetContextType } from '../types/dashboard';

export const FleetContext = createContext<FleetContextType | null>(null);

export const useFleet = () => {
    const context = useContext(FleetContext);
    if (!context) throw new Error("useFleet must be used within a FleetProvider");

    return context;
};
