import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Card from './Card';
import IconButton from './IconButton';
import { useFleet } from '../../contexts/FleetContext';

const inputClass = 'min-w-0 flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500';

export default function ModelsCard() {
    const { models, aircraft, createModel, deleteModel } = useFleet();
    const [name, setName] = useState('');
    const [manufacturer, setManufacturer] = useState('');
    const [type, setType] = useState('');

    const add = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (await createModel({ name: name.trim(), manufacturer: manufacturer.trim(), type: type.trim() })) {
            setName('');
            setManufacturer('');
            setType('');
        }
    };

    return (
        <Card title="Aircraft models">
            <ul className="divide-y divide-gray-100 -mt-2 mb-4">
                {models.map((m) => {
                    const inUse = aircraft.some((a) => a.modelId === m.id);
                    return (
                        <li key={m.id} className="py-2 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-sm">{m.name}</p>
                                <p className="text-xs text-gray-500">{m.manufacturer} · {m.type}</p>
                            </div>
                            <IconButton label={inUse ? 'Model is in use by aircraft' : 'Delete model'} danger disabled={inUse} onClick={() => deleteModel(m)}>
                                <Trash2 size={16} />
                            </IconButton>
                        </li>
                    );
                })}
            </ul>
            <form onSubmit={add} className="flex flex-wrap gap-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Model name" className={inputClass} />
                <input required value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="Manufacturer" className={inputClass} />
                <input required value={type} onChange={(e) => setType(e.target.value)} placeholder="Type" className={inputClass} />
                <button type="submit" className="flex items-center gap-1 border border-gray-300 hover:bg-gray-50 text-gray-800 text-sm font-medium py-1.5 px-3 rounded-md cursor-pointer">
                    <Plus size={16} /> Add
                </button>
            </form>
        </Card>
    );
}
