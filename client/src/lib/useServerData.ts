import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from './auth';

export function useServerData<T>(load: () => Promise<T>, initial: T) {
    const [data, setData] = useState<T>(initial);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const reload = useCallback(async () => {
        try {
            setData(await load());
            setError('');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [load]);

    useEffect(() => {
        reload();
    }, [reload]);

    return { data, setData, loading, error, setError, reload };
}
