import type { TextFieldProps } from '../../types/dashboard';

export default function TextField({ label, name, value, type = 'text', onChange }: TextFieldProps) {
    return (
        <label className="block">
            <p className="text-sm text-gray-600 mb-1">{label}</p>
            <input
                name={name}
                type={type}
                value={value}
                min={type === 'number' ? 0 : undefined}
                onChange={onChange}
                required
                className="w-full px-3 py-1.5 border border-gray-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
            />
        </label>
    );
}
