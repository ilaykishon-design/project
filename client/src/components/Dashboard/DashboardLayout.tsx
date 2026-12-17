import { LogOut } from 'lucide-react';
import { useUser } from '../../contexts/UserContext';
import NavButton from './NavButton';
import StatusBanner from './StatusBanner';
import type { DashboardLayoutProps } from '../../types/dashboard';

const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function DashboardLayout({ subtitle, nav, active, onSelect, children }: DashboardLayoutProps) {
    const { user, handleLogout } = useUser();
    const title = nav.find((item) => item.id === active)?.label;

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900">

            <header className="sticky top-0 z-40 bg-gray-900 text-gray-300">
                <div className="max-w-7xl mx-auto px-6 sm:px-8 h-14 flex items-center gap-6">
                    <p dir="rtl" lang="he" className="text-xl font-bold text-white shrink-0">שח"ק</p>

                    <nav className="flex-1 min-w-0 flex gap-1 overflow-x-auto">
                        {nav.map((item) => <NavButton key={item.id} item={item} active={active === item.id} onClick={() => onSelect(item.id)} />)}
                    </nav>

                    <div className="shrink-0 flex items-center gap-3">
                        <div className="hidden lg:block text-right">
                            <p className="text-sm text-white">{user?.name}</p>
                            <p className="text-xs text-gray-500">{subtitle}</p>
                        </div>
                        <button onClick={handleLogout} title="Log out" aria-label="Log out" className="p-1.5 rounded text-gray-500 hover:text-white hover:bg-gray-800 cursor-pointer">
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </header>

            <div className="border-b border-gray-200 bg-white">
                <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4">
                    <p className="text-lg font-semibold">{title}</p>
                    <p className="text-xs text-gray-500">{today}</p>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-6 sm:px-8 py-6">
                <StatusBanner />
                {children}
            </main>
        </div>
    );
}
