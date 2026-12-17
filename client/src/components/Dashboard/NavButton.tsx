import type { NavButtonProps } from '../../types/dashboard';

export default function NavButton({ item, active, onClick }: NavButtonProps) {
    const Icon = item.icon;

    return (
        <button onClick={onClick}
            className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded text-sm cursor-pointer ${active ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}`}>
            <Icon size={18} className={active ? 'text-blue-400' : 'text-gray-500'} />
            {item.label}
        </button>
    );
}
