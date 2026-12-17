import { CheckCircle2, XCircle } from 'lucide-react';
import InfoRow from '../InfoRow';
import { useRoute } from '../../../contexts/RouteContext';

export default function PlanSummary() {
    const { plan, selected, deviation } = useRoute();
    if (!plan) return null;

    return (
        <div className="mt-6 space-y-3 text-sm">
            <div className={`flex items-center gap-2 font-medium ${plan.ready ? 'text-green-700' : 'text-red-700'}`}>
                {plan.ready ? <CheckCircle2 size={16} /> : <XCircle size={16} />} {plan.reason}
            </div>
            <InfoRow label="Route length" value={`${plan.path.length - 1} cells`} />
            <InfoRow label="Estimated flight time" value={`${plan.flightHours} hrs`} />
            <InfoRow label="Expected added wear" value={`+${plan.expectedWear}%`} />
            {selected && <InfoRow label="Wear at destination" value={`${Math.round((selected.wearPercent ?? 0) + plan.expectedWear)}%`} />}
            {plan.iterations !== undefined && <InfoRow label="Value Iteration sweeps" value={`${plan.iterations}`} />}
            {deviation && <p className="text-xs text-orange-600">Re-planned from the new position.</p>}
        </div>
    );
}
