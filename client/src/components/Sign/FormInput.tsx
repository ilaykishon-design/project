import { useId } from 'react';
import type { FormInputProps } from '../../types/auth';

export default function FormInput({ label, type, value, placeholder, onChange, icon, autoComplete, minLength }: FormInputProps) {
    const id = useId();

    return (
        <div className="mb-4 w-full">
            <label htmlFor={id} className="block text-gray-700 text-sm font-bold mb-2">
                {label}
            </label>
            <div className="relative">
                {icon && (
                    <div className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
                        {icon}
                    </div>
                )}
                <input
                    id={id}
                    type={type}
                    value={value}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    minLength={minLength}
                    onChange={(e) => onChange(e.target.value)}
                    required
                    className={`w-full ${icon ? 'pl-10' : 'pl-3'} pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500`}
                />
            </div>
        </div>
    );
}
