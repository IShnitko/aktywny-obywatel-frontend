// usePortalData.js — centralne ładowanie realnych danych portalu z API.
// Zamiast zahardkodowanych liczb i fałszywych kart pobieramy zgłoszenia,
// kategorie oraz ID zgłoszeń z głosowaniami/inicjatywami (/api/community/map)
// i wyliczamy wszystko dynamicznie na frontendzie.
//
// WAŻNE (anti-deadlock): wszystkie listy wyprowadzone (initiativeComplaints,
// stats) są memoizowane, a wspólne ładowanie deduplikowane modułowym cache'em
// (TTL) — dzięki temu kilka komponentów na stronie współdzieli JEDNO ładowanie
// i żadna referencja nie zmienia się przy każdym renderze (co tworzyło
// nieskończoną pętlę render→effect→fetch→setState przy powrocie na /inicjatywy).
import { useEffect, useMemo, useState, useCallback } from 'react';
import { complaintService } from '../services/complaintService';
import { communityService } from '../services/communityService';

const MAX_COMPLAINT_PAGES = 10;
const PAGE_SIZE = 100;
const CACHE_TTL_MS = 120000; // 2 min — navigacja bez ponownych zbiórek

const fetchAllComplaints = async () => {
    const first = await complaintService.getAll(0, PAGE_SIZE);
    const content = [...(first.content || [])];
    const totalPages = Math.min(first.totalPages || 1, MAX_COMPLAINT_PAGES);
    for (let page = 1; page < totalPages; page += 1) {
        // eslint-disable-next-line no-await-in-loop
        const next = await complaintService.getAll(page, PAGE_SIZE);
        content.push(...(next.content || []));
    }
    return { complaints: content, totalElements: first.totalElements ?? content.length };
};

// Pobierz ID zgłoszeń z trzech źródeł: trwające głosowania, zakwalifikowane
// do samoorganizacji oraz zgłoszenia z aktywną inicjtywą mieszkańców.
const fetchCommunityIdSets = async () => {
    const safe = (filter) =>
        communityService
            .getMapIds(filter)
            .then((ids) => (Array.isArray(ids) ? ids : []))
            .catch(() => []);
    const [voting, qualified, initiative] = await Promise.all([
        safe('voting'),
        safe('qualified'),
        safe('initiative'),
    ]);
    return { voting, qualified, initiative };
};

// ---------------------------------------------------------------------------
// Współdzielony cache modułowy — jeden przebieg ładowania dla wszystkich
// komponentów zamontowanych w tym samym momencie (Hero, Stats, IdeaVoting…).
// ---------------------------------------------------------------------------
let portalCache = { promise: null, data: null, at: 0 };

const fetchPortalData = async () => {
    const [complaintsResult, categoriesResult, idSets] = await Promise.all([
        fetchAllComplaints(),
        complaintService.getCategories().catch(() => []),
        fetchCommunityIdSets(),
    ]);
    return {
        complaints: complaintsResult.complaints,
        totalComplaints: complaintsResult.totalElements,
        categories: Array.isArray(categoriesResult) ? categoriesResult : [],
        communityIds: idSets,
    };
};

const loadPortalData = () => {
    if (portalCache.promise && Date.now() - portalCache.at < CACHE_TTL_MS) {
        return portalCache.promise;
    }
    portalCache.at = Date.now();
    portalCache.promise = fetchPortalData()
        .then((data) => {
            portalCache.data = data;
            return data;
        })
        .catch((err) => {
            // pozwól na ponowną próbę po błędzie
            portalCache.promise = null;
            throw err;
        });
    return portalCache.promise;
};

const invalidatePortalCache = () => {
    portalCache = { promise: null, data: null, at: 0 };
};

export const usePortalData = () => {
    // Start z danych z cache (jeśli są) — bez zbędnych skeletonów i ponownych fetchy
    const [data, setData] = useState(() => portalCache.data);
    const [loading, setLoading] = useState(() => !portalCache.data);
    const [error, setError] = useState(false);

    const load = useCallback(async ({ force = false } = {}) => {
        if (force) invalidatePortalCache();
        if (!force && portalCache.data) {
            setData(portalCache.data);
            setError(false);
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(false);
        try {
            const fresh = await loadPortalData();
            setData(fresh);
        } catch (err) {
            console.error('Failed to load portal data:', err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const { complaints, totalComplaints, categories, communityIds } = data ?? {
        complaints: [], totalComplaints: null, categories: [], communityIds: { voting: [], qualified: [], initiative: [] },
    };

    // Memoizacja: stabilna referencja między renderami — efekty w komponentach
    // (setVoteCounts / setAssessments) nie zapętlają się przy powrocie na stronę.
    const initiativeComplaints = useMemo(() => {
        const ids = new Set([...communityIds.voting, ...communityIds.qualified, ...communityIds.initiative]);
        return complaints
            .filter((c) => ids.has(Number(c.id)))
            .map((c) => ({
                ...c,
                isVoting: communityIds.voting.includes(Number(c.id)),
                isQualified: communityIds.qualified.includes(Number(c.id)),
                hasInitiative: communityIds.initiative.includes(Number(c.id)),
            }));
    }, [complaints, communityIds]);

    const stats = useMemo(() => ({
        total: totalComplaints ?? complaints.length,
        resolved: complaints.filter((c) => c.status === 'RESOLVED').length,
        inProgress: complaints.filter((c) => ['ROUTED', 'IN_PROGRESS'].includes(c.status)).length,
        activeInitiatives: communityIds.voting.length + communityIds.qualified.length + communityIds.initiative.length,
        categoriesCount: categories.length,
    }), [complaints, totalComplaints, categories, communityIds]);

    const reload = useCallback(() => load({ force: true }), [load]);

    return {
        complaints,
        totalComplaints,
        categories,
        communityIds,
        initiativeComplaints,
        stats,
        loading,
        error,
        reload,
    };
};

export default usePortalData;
