import Card from './Card';
import { useFleet } from '../../contexts/FleetContext';
import type { Role } from '../../types/auth';

export default function UsersTable() {
    const { users, updateUser } = useFleet();

    return (
        <Card title="Users and permissions">
            <div className="overflow-x-auto -mx-5 px-5">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                            <th className="py-2 pr-4 font-normal">Name</th>
                            <th className="py-2 pr-4 font-normal">Email</th>
                            <th className="py-2 pr-4 font-normal">Role</th>
                            <th className="py-2 pr-4 font-normal">Level</th>
                            <th className="py-2 pr-4 font-normal">Status</th>
                            <th className="py-2" />
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u.id} className={`border-b border-gray-100 ${u.active ? '' : 'opacity-60'}`}>
                                <td className="py-2.5 pr-4 font-medium">{u.name}</td>
                                <td className="py-2.5 pr-4 text-gray-600">{u.email}</td>
                                <td className="py-2.5 pr-4">
                                    <select value={u.role} onChange={(e) => updateUser(u, { role: e.target.value as Role })}
                                        className="px-2 py-1 border border-gray-300 rounded-md bg-white focus:outline-none focus:border-blue-500">
                                        <option value="USER">Maintenance Technician</option>
                                        <option value="ADMIN">Admin</option>
                                    </select>
                                </td>
                                <td className="py-2.5 pr-4 text-gray-700">{u.role === 'USER' && u.techLevel ? `Level ${u.techLevel}` : '—'}</td>
                                <td className="py-2.5 pr-4">
                                    <div className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                                        <div className={`w-1.5 h-1.5 rounded-full ${u.active ? 'bg-green-500' : 'bg-gray-300'}`} />
                                        <p>{u.active ? 'Active' : 'Disabled'}</p>
                                    </div>
                                </td>
                                <td className="py-2.5 text-right">
                                    <button onClick={() => updateUser(u, { active: !u.active })}
                                        className={`text-sm cursor-pointer hover:underline ${u.active ? 'text-gray-500 hover:text-red-600' : 'text-blue-600'}`}>
                                        {u.active ? 'Disable' : 'Enable'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
