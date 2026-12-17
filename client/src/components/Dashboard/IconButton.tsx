import type { IconButtonProps } from '../../types/dashboard';

export default function IconButton({ label, onClick, danger, disabled, children }: IconButtonProps) {
    return (
        <button title={label} aria-label={label} onClick={onClick} disabled={disabled}
            className={`p-1.5 rounded text-gray-400 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${danger ? 'hover:text-red-600 disabled:hover:text-gray-400' : 'hover:text-gray-900'}`}>
            {children}
        </button>
    );
}
