// initiativeLifecycle.js — stan maszyny 6-etapowego cyklu życia inicjatywy
// (spec etapy 1-6), trwały w localStorage per zgłoszenie. Backend wywoływany
// jest tam, gdzie jest zgodny (głosowanie konsultacji, zgłoszenie udziału,
// decyzje moderacji, punkty); reszta przejść żyje po stronie frontu.

export const STAGES = {
    NONE: 'NONE',
    PROPOSING: 'PROPOSING',
    AUTO_VERIFICATION: 'AUTO_VERIFICATION',
    PENDING_ADMIN_APPROVAL: 'PENDING_ADMIN_APPROVAL',
    VOTING_ACTIVE: 'VOTING_ACTIVE',
    APPROVED_EVENT: 'APPROVED_EVENT',
    COMPLETED: 'COMPLETED',
    REJECTED: 'REJECTED',           // odrzucona przez urząd / brak kworum
};

const key = (complaintId) => `ao_initiative_${complaintId}`;

export function emptyState() {
    return {
        stage: STAGES.NONE,
        proposal: null,          // { title, plan, participants, place, dateTime, tools, organizerName, organizerEmail }
        autoVerdict: null,       // 'PASSED' | { reason }
        votes: { tak: 0, nie: 0 },
        myVote: null,            // 'tak' | 'nie'
        closedReason: null,      // 'approved' | 'no_quorum'
        participants: [],        // [{ email, name, joinedAt, checkedIn, checkInMethod, presentByOrganizer }]
        rollCall: false,
        checkInCode: null,
        report: null,            // { description, photoUrls: [] }
        backendInitiativeId: null,
        rejectedReason: null,
        updatedAt: null,
    };
}

export function loadLifecycle(complaintId) {
    try {
        const raw = localStorage.getItem(key(complaintId));
        if (!raw) return emptyState();
        return { ...emptyState(), ...JSON.parse(raw) };
    } catch {
        return emptyState();
    }
}

export function saveLifecycle(complaintId, state) {
    try {
        localStorage.setItem(key(complaintId), JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
    } catch {
        // brak miejsca w localStorage — cykl po prostu nie będzie trwały
    }
    notifyLifecycleChanged(complaintId);
}

// ---------------------------------------------------------------------------
// Reaktywność: subskrypcje zmian cyklu życia. saveLifecycle() zwiększa wersję,
// powiadamia subskrybentów (useSyncExternalStore) i rozsyła zdarzenie DOM
// `ao-lifecycle-changed` — dzięki temu listy i panele odświeżają się NATYCHMIAST
// po decyzji urzędu (zatwierdzenie / sprzeciw / głos / check-in), bez ręcznego
// odświeżania.
// ---------------------------------------------------------------------------
let lifecycleVersion = 0;
const lifecycleListeners = new Set();

export function getLifecycleVersion() {
    return lifecycleVersion;
}

export function subscribeLifecycle(listener) {
    lifecycleListeners.add(listener);
    return () => lifecycleListeners.delete(listener);
}

export function notifyLifecycleChanged(complaintId) {
    lifecycleVersion += 1;
    lifecycleListeners.forEach((fn) => {
        try { fn(complaintId); } catch { /* błędny nasłuchujący — ignorujemy */ }
    });
    try {
        window.dispatchEvent(new CustomEvent('ao-lifecycle-changed', { detail: { complaintId } }));
    } catch { /* środowisko bez DOM (testy) — ignorujemy */ }
}

/** Czy to jest konto urzędu (nie może głosować — spec etap 4). */
export function isOfficeAccount(user) {
    return user?.role === 'admin' || user?.role === 'moderator';
}

/** Próg zamknięcia głosowania (demo): min. 3 głosy „Tak” i przewaga nad „Nie”. */
export const VOTE_MIN_TAK = 3;

export function voteOutcome(votes) {
    if (votes.tak >= VOTE_MIN_TAK && votes.tak > votes.nie) return 'approved';
    if (votes.tak + votes.nie === 0) return null;
    return 'pending';
}
