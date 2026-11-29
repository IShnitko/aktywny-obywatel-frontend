// useAdminData.js — hook panelu administracyjnego na adminCacheStore.
// Dane ładują się RAZ (Promise.all) i serwowane są z pamięci (0 ms) przy
// przełączaniu zakładek; `refresh()` wymusza pobranie (przycisk „Odśwież dane”).
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { getAdminData, subscribeAdminData, getSnapshot } from '../services/adminCacheStore';

const subscribe = (fn) => subscribeAdminData(fn);

export const useAdminData = () => {
    const data = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [loadedOnce, setLoadedOnce] = useState(false);

    useEffect(() => {
        let mounted = true;
        setRefreshing(true);
        getAdminData()
            .then(() => { if (mounted) setLoadedOnce(true); })
            .catch((err) => { if (mounted) setError(err?.message ?? 'Nie udało się pobrać danych panelu'); })
            .finally(() => { if (mounted) setRefreshing(false); });
        return () => { mounted = false; };
    }, []);

    const refresh = useCallback(async () => {
        setRefreshing(true);
        setError(null);
        try {
            await getAdminData({ force: true });
        } catch (err) {
            setError(err?.message ?? 'Nie udało się odświeżyć danych');
        } finally {
            setRefreshing(false);
        }
    }, []);

    return { data, refreshing, error, refresh, loadedOnce };
};

export default useAdminData;
