import { createContext, useContext } from 'react';
import type { RouteContextType } from '../types/dashboard';

export const RouteContext = createContext<RouteContextType | null>(null);

export const useRoute = () => {
    const context = useContext(RouteContext);
    if (!context) throw new Error("useRoute must be used within a RouteProvider");

    return context;
};
