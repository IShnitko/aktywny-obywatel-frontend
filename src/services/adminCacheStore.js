// adminCacheStore.js — cache pamięci danych Panelu Administracyjnego.
// Cel: przełączanie zakładek panelu BEZ ponownych zapytań i bez migania
// skeletonami — dane ładowane raz (Promise.all) i serwowane z pamięci (0 ms),
// staleTime 5 min; akcje administratora stosują optimistic updates (stan
// lokalny aktualizowany natychmiast, zapytanie leci równolegle).

import { adminService } from './adminService';
import { communityService } from './communityService';
import { categorySuggestionService } from './categorySuggestionService';

const STALE_TIME_MS = 5 * 60 * 1000;

const cache = {
    at: 0,                    // timestamp ostatniego pełnego ładowania
    loadingPromise: null,
    data: {
        reports: [],          // wszystkie zgłoszenia (z autorem, flattened)
        summary: null,        // /api/stats/summary
        districts: [],
        queue: [],            // zgłoszenia naruszeń (WF-77)
        log: [],              // dziennik moderacji (WF-79)
        proposals: [],        // propozycje kategorii (localStorage hybrid)
        users: [],
        departments: [],
        communityStats: null,
    },
    listeners: new Set(),
};

const notify = () => {
    cache.listeners.forEach((fn) => {
        try { fn(cache.data); } catch { /* listener błędny — ignorujemy */ }
    });
};

const fetchAll = async () => {
    const [reports, summary, districts, queue, log, users, departments, communityStats] = await Promise.all([
        adminService.getAllReports({ size: 300 }, 0, 300).catch(() => ({ content: [] })),
        adminService.getStats().catch(() => null),
        import('./statsService').then((m) => m.statsService.getDistricts().catch(() => [])).catch(() => []),
        communityService.getModerationQueue().catch(() => []),
        communityService.getModerationLog().catch(() => []),
        adminService.getUsers().catch(() => []),
        adminService.getDepartments().catch(() => []),
        communityService.getCommunityStats().catch(() => null),
    ]);

    // Нормализуем статус: seeder пишет 'pending', сервис — 'PENDING_APPROVAL'
    // getAll() асинхронный — обязательно await (иначе Promise.map падает)
    const rawProposals = await (categorySuggestionService.getAll
        ? categorySuggestionService.getAll().catch(() => [])
        : Promise.resolve([]));
    const proposals = (Array.isArray(rawProposals) ? rawProposals : []).map((pr) => ({
        ...pr,
        status: pr.status === 'PENDING_APPROVAL' || pr.status === 'pending' ? 'pending' : pr.status,
    }));

    return {
        reports: reports?.content ?? [],
        summary: summary && summary.byStatus ? summary : null,
        districts: Array.isArray(districts) ? districts : [],
        queue: Array.isArray(queue) ? queue : [],
        log: Array.isArray(log) ? log : [],
        proposals: Array.isArray(proposals) ? proposals : [],
        users: Array.isArray(users) ? users : [],
        departments: Array.isArray(departments) ? departments : [],
        communityStats,
    };
};

/**
 * Zwraca dane panelu z cache; jeśli cache jest świeży (< staleTime) — 0 ms.
 * `force` pomija świeżość i pobiera ponownie (przycisk „Odśwież dane”).
 */
export const getAdminData = ({ force = false } = {}) => {
    const fresh = Date.now() - cache.at < STALE_TIME_MS;
    if (!force && cache.at > 0 && fresh && cache.data.reports.length >= 0 && cache.loadingPromise === null) {
        return Promise.resolve({ data: cache.data, fromCache: true });
    }
    if (!cache.loadingPromise) {
        cache.loadingPromise = fetchAll()
            .then((data) => {
                cache.data = data;
                cache.at = Date.now();
                cache.loadingPromise = null;
                notify();
                return { data, fromCache: false };
            })
            .catch((err) => {
                cache.loadingPromise = null;
                throw err;
            });
    }
    return cache.loadingPromise;
};

export const subscribeAdminData = (fn) => {
    cache.listeners.add(fn);
    return () => cache.listeners.delete(fn);
};

export const getSnapshot = () => cache.data;
export const isStale = () => Date.now() - cache.at >= STALE_TIME_MS;

// ---------------------------------------------------------------------------
// Optimistic updates — stan lokalny zmienia się natychmiast, serwer równolegle
// ---------------------------------------------------------------------------
export const patchReport = (id, patch) => {
    cache.data.reports = cache.data.reports.map((r) => (r.id === id ? { ...r, ...patch } : r));
    notify();
};

export const patchQueueAfterResolve = (reportId, patch) => {
    cache.data.queue = cache.data.queue
        .map((r) => (r.id === reportId ? { ...r, ...patch } : r))
        .filter((r) => (patch.resolved ? r.id !== reportId : true));
    notify();
};

export const setProposalStatus = (proposalId, status) => {
    cache.data.proposals = cache.data.proposals.map((p) => (p.id === proposalId ? { ...p, status } : p));
    notify();
};

export const patchLog = (entry) => {
    cache.data.log = [entry, ...cache.data.log].slice(0, 50);
    notify();
};

export const invalidate = () => {
    cache.at = 0;
    cache.loadingPromise = null;
};

export default { getAdminData, subscribeAdminData, getSnapshot, patchReport, patchQueueAfterResolve, setProposalStatus, patchLog, invalidate, isStale };
