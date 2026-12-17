import type { AlertFilter, AlertFilterTabsProps } from '../../types/dashboard';

const filters: AlertFilter[] = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'];

export default function AlertFilterTabs({ value, onChange }: AlertFilterTabsProps) {
    return (
        <div className="flex gap-4 text-sm">
            {filters.map((f) => (
                <button key={f} onClick={() => onChange(f)}
                    className={`cursor-pointer first-letter:uppercase ${value === f ? 'text-gray-900 font-medium underline underline-offset-4 decoration-2 decoration-blue-600' : 'text-gray-500 hover:text-gray-800'}`}>
                    {f.replace('_', ' ').toLowerCase()}
                </button>
            ))}
        </div>
    );
}
