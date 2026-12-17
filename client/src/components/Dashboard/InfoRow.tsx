import type { InfoRowProps } from '../../types/dashboard';

export default function InfoRow({ label, value }: InfoRowProps) {
    return (
        <div className="flex justify-between border-b border-gray-100 pb-2">
            <p className="text-gray-500">{label}</p>
            <p className="tabular-nums">{value}</p>
        </div>
    );
}
