import type { SelectFieldProps } from '../../types/dashboard';

export default function SelectField({ label, name, value, onChange, children }: SelectFieldProps) {
    return (
        <label className="block">
            <p className="text-sm text-gray-600 mb-1">{label}</p>
            <select
                name={name}
                value={value}
                onChange={onChange}
                className="w-full px-3 py-1.5 border border-gray-300 rounded-md bg-white focus:outline-none focus:border-blue-500">
                {children}
            </select>
        </label>
    );
}
