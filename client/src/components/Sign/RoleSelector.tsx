import { useId } from 'react';
import type { RoleSelectorProps, Role } from '../../types/auth';

export default function RoleSelector({ value, onChange, icon }: RoleSelectorProps) {
    const id = useId();

    return (
        <div className="mb-6 w-full">
            <label htmlFor={id} className="block text-gray-700 text-sm font-bold mb-2">
                Role
            </label>
            <div className="relative">
                {icon && (
                    <div className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
                        {icon}
                    </div>
                )}
                <select
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value as Role)}
                    className={`w-full ${icon ? 'pl-10' : 'pl-3'} pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white`}>
                    <option value="USER">Maintenance Technician</option>
                    <option value="ADMIN">Admin</option>
                </select>
            </div>
        </div>
    );
}
