import type { StatCardProps, Tone } from '../../types/dashboard';

const tones: Record<Tone, string> = {
    neutral: 'text-gray-900',
    good: 'text-green-700',
    warn: 'text-amber-600',
    bad: 'text-red-600',
};

export default function StatCard({ label, value, note, tone = 'neutral' }: StatCardProps) {
    return (
        <div className="bg-white rounded-lg border border-gray-200 px-5 py-4">
            <p className="text-sm text-gray-500">{label}</p>
            <p className={`text-3xl font-semibold tabular-nums mt-1 ${tones[tone]}`}>{value}</p>
            {note && <p className="text-xs text-gray-400 mt-1">{note}</p>}
        </div>
    );
}
