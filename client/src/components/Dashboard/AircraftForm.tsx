import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import TextField from './TextField';
import SelectField from './SelectField';
import { useFleet } from '../../contexts/FleetContext';
import { startingValues, trimText } from '../../lib/aircraftForm';
import type { AircraftFormProps, FieldChange } from '../../types/dashboard';

const numberFields = ['modelId', 'engineHours', 'flightCount'];

export default function AircraftForm({ initial, onClose }: AircraftFormProps) {
    const { models, saveAircraft } = useFleet();
    const [form, setForm] = useState(startingValues(initial, models[0]?.id ?? 0));

    const handleChange = (e: FieldChange) => {
        const { name, value } = e.target;
        const newValue = numberFields.includes(name) ? Number(value) : value;
        setForm({ ...form, [name]: newValue });
    };

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const saved = await saveAircraft(trimText(form), initial?.id);
        if (saved) onClose();
    };

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/40 flex items-center justify-center p-4" onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
                <div className="flex items-center justify-between mb-5">
                    <p className="text-lg font-semibold">{initial ? 'Edit Aircraft' : 'Add Aircraft'}</p>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700 cursor-pointer"><X /></button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <TextField label="Tail number" name="tailNumber" value={form.tailNumber} onChange={handleChange} />
                    <TextField label="Serial number" name="serialNumber" value={form.serialNumber} onChange={handleChange} />

                    <SelectField label="Model" name="modelId" value={form.modelId} onChange={handleChange}>
                        {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </SelectField>

                    <TextField label="Series" name="seriesCode" value={form.seriesCode} onChange={handleChange} />
                    <TextField label="Base" name="baseName" value={form.baseName} onChange={handleChange} />

                    <SelectField label="Status" name="readiness" value={form.readiness} onChange={handleChange}>
                        <option value="READY">Ready</option>
                        <option value="LIMITED">Limited</option>
                        <option value="GROUNDED">Grounded</option>
                    </SelectField>

                    <TextField label="Engine hours" name="engineHours" type="number" value={form.engineHours} onChange={handleChange} />
                    <TextField label="Flight count" name="flightCount" type="number" value={form.flightCount} onChange={handleChange} />
                </div>

                <p className="text-xs text-gray-400 mt-4">Wear, RUL and anomaly score are filled in by the prediction models.</p>

                <div className="flex justify-end gap-2 mt-6">
                    <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-md text-sm text-gray-700 hover:bg-gray-100 cursor-pointer">Cancel</button>
                    <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-1.5 px-4 rounded-md cursor-pointer">Save</button>
                </div>
            </form>
        </div>
    );
}
