import type { AlertStatus, Readiness, Severity } from '../../types/fleet';
import type { BadgeProps } from '../../types/dashboard';

const dots: Record<Readiness | Severity | AlertStatus, string> = {
    READY: 'bg-green-500',
    LIMITED: 'bg-amber-500',
    GROUNDED: 'bg-red-500',
    LOW: 'bg-gray-400',
    MEDIUM: 'bg-amber-500',
    HIGH: 'bg-orange-500',
    CRITICAL: 'bg-red-600',
    OPEN: 'bg-blue-500',
    IN_PROGRESS: 'bg-violet-500',
    RESOLVED: 'bg-green-500',
    DISMISSED: 'bg-gray-300',
};

export default function Badge({ value }: BadgeProps) {
    const text = value.replace('_', ' ').toLowerCase();

    return (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-700">
            <div className={`w-1.5 h-1.5 rounded-full ${dots[value]}`} />
            <p className="first-letter:uppercase">{text}</p>
        </div>
    );
}
