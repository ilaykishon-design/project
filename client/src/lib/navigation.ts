import { LayoutDashboard, Plane, BellRing, Users, Map, Wrench, History } from 'lucide-react';
import type { NavItem } from '../types/dashboard';

export const adminNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'aircraft', label: 'Aircraft & Models', icon: Plane },
    { id: 'alerts', label: 'Alerts', icon: BellRing },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'routes', label: 'Route Planning', icon: Map },
];

export const userNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'calls', label: 'Service Calls', icon: Wrench },
    { id: 'aircraft', label: 'Aircraft Catalog', icon: Plane },
    { id: 'history', label: 'Maintenance History', icon: History },
    { id: 'routes', label: 'Route Planning', icon: Map },
];
