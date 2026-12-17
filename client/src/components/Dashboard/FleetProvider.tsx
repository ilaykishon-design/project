import { useEffect, useState } from 'react';
import { FleetContext } from '../../contexts/FleetContext';
import { useUser } from '../../contexts/UserContext';
import { api } from '../../lib/api';
import { getErrorMessage } from '../../lib/auth';
import { useServerData } from '../../lib/useServerData';
import type { FleetContextType, FleetProviderProps } from '../../types/dashboard';
import type { MaintenanceRecord, ManagedUser } from '../../types/fleet';

async function noUsers(): Promise<ManagedUser[]> {
    return [];
}

export default function FleetProvider({ withUsers = false, children }: FleetProviderProps) {
    const { user } = useUser();

    const aircraft = useServerData(api.aircraft, []);
    const models = useServerData(api.models, []);
    const alerts = useServerData(api.alerts, []);
    const trend = useServerData(api.wearTrend, []);
    const users = useServerData(withUsers ? api.users : noUsers, []);

    const [historyId, setHistoryId] = useState(0);
    const [historyVersion, setHistoryVersion] = useState(0);
    const [records, setRecords] = useState<MaintenanceRecord[]>([]);
    const [actionError, setActionError] = useState('');

    const selectedHistory = historyId || aircraft.data[0]?.id || 0;

    useEffect(() => {
        if (!selectedHistory) return;

        api.maintenance(selectedHistory).then(setRecords).catch((err) => setActionError(getErrorMessage(err)));
    }, [selectedHistory, historyVersion]);

    const run = async (action: () => Promise<unknown>) => {
        try {
            setActionError('');
            await action();
            return true;
        } catch (err) {
            setActionError(getErrorMessage(err));
            return false;
        }
    };

    const me = Number(user?.id);

    const value: FleetContextType = {
        aircraft: aircraft.data,
        models: models.data,
        alerts: alerts.data,
        users: users.data,
        trend: trend.data,
        records,
        historyId: selectedHistory,
        setHistoryId,
        loading: aircraft.loading || models.loading || alerts.loading,
        error: actionError || aircraft.error || models.error || alerts.error || trend.error || users.error,
        clearError: () => setActionError(''),
        tailOf: (id) => aircraft.data.find((a) => a.id === id)?.tailNumber ?? '—',
        isMine: (a) => a.assignedToId === me,

        saveAircraft: async (input, id) => {
            const ok = await run(() => api.saveAircraft(input, id));
            if (ok) aircraft.reload();

            return ok;
        },

        deleteAircraft: async (a) => {
            if (!confirm(`Delete aircraft ${a.tailNumber}? Its flights, alerts and maintenance history are deleted too.`)) return;

            if (await run(() => api.deleteAircraft(a.id))) {
                aircraft.setData((list) => list.filter((x) => x.id !== a.id));
                alerts.reload();
            }
        },

        createModel: (m) => run(async () => {
            const created = await api.createModel(m);
            models.setData((list) => [...list, created]);
        }),

        deleteModel: async (m) => {
            await run(async () => {
                await api.deleteModel(m.id);
                models.setData((list) => list.filter((x) => x.id !== m.id));
            });
        },

        updateUser: async (u, data) => {
            await run(async () => {
                const updated = await api.updateUser(u.id, data);
                users.setData((list) => list.map((x) => x.id === u.id ? updated : x));
            });
        },

        takeAlert: async (a) => {
            await run(() => api.takeAlert(a.id));
            alerts.reload();
        },

        closeAlert: async (a, status, notes) => {
            if (await run(() => api.closeAlert(a.id, status, notes))) {
                await Promise.all([alerts.reload(), aircraft.reload()]);
                setHistoryVersion((v) => v + 1);
            }
        },
    };

    return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}
