import type { IconButtonProps } from '../../types/dashboard';

export default function IconButton({ label, onClick, danger, children }: IconButtonProps) {
    return (
        <button title={label} aria-label={label} onClick={onClick}
            className={`p-1.5 rounded cursor-pointer ${danger ? 'hover:text-red-600' : 'hover:text-gray-900'}`}>
            {children}
        </button>
    );
}
