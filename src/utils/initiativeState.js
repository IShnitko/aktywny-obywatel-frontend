// initiativeState.js — JEDYNE źródło prawdy o stanie inicjatywy mieszkańców.
// Używane równocześnie przez /inicjatywy, stronę główną (sekcje inicjatyw)
// oraz kartę szczegółów /zgloszenie/:id — dzięki temu status na liście
// jest zawsze identyczny ze statusem w szczegółach zgłoszenia.
//
// Stan wyliczamy, scalając trzy źródła sygnałów (w kolejności priorytetu):
//  1. Maszyna stanów cyklu życia (localStorage per zgłoszenie — InitiativeLifecyclePanel),
//  2. Sygnały backendu /api/community/map (trwające głosowanie / zakwalifikowane / inicjatywa),
//  3. Status zgłoszenia (NEW / ROUTED / IN_PROGRESS / RESOLVED / ARCHIVED).
import { STAGES, loadLifecycle } from './initiativeLifecycle';
import { STATUS_COLORS } from '../config/mapConfig';

// Klucze stanów prezentowanych w UI (etykiety w locales: initiative.stages.*)
export const INITIATIVE_STATE = {
    PENDING_APPROVAL: 'PENDING_ADMIN_APPROVAL',
    VOTING: 'VOTING_ACTIVE',
    RECRUITING: 'APPROVED_EVENT',
    CONFIRMED: 'APPROVED_EVENT_CONFIRMED',
    COMPLETED: 'COMPLETED',
    REJECTED: 'REJECTED',
    NO_INITIATIVE: 'NONE',
    PROPOSING: 'PROPOSING',
    AUTO_VERIFICATION: 'AUTO_VERIFICATION',
};

/** Kolory badge'y spójne z panelem cyklu życia. */
export const INITIATIVE_STATE_COLORS = {
    NONE: '#0D9488',
    PROPOSING: '#0EA5E9',
    AUTO_VERIFICATION: '#0EA5E9',
    PENDING_ADMIN_APPROVAL: '#F59E0B',
    VOTING_ACTIVE: '#0EA5E9',
    APPROVED_EVENT: '#059669',
    APPROVED_EVENT_CONFIRMED: '#059669',
    COMPLETED: '#2E7D32',
    REJECTED: '#E53935',
};

// Mapowanie etapów maszyny stanów (localStorage) na klucz publiczny
const stageToState = (stage) => {
    switch (stage) {
        case STAGES.PROPOSING:
        case STAGES.AUTO_VERIFICATION:
            return stage;
        case STAGES.PENDING_ADMIN_APPROVAL:
            return INITIATIVE_STATE.PENDING_APPROVAL;
        case STAGES.VOTING_ACTIVE:
            return INITIATIVE_STATE.VOTING;
        case STAGES.APPROVED_EVENT:
            return INITIATIVE_STATE.RECRUITING;
        case STAGES.COMPLETED:
            return INITIATIVE_STATE.COMPLETED;
        case STAGES.REJECTED:
            return INITIATIVE_STATE.REJECTED;
        default:
            return null; // NONE — decydują sygnały backendu / status zgłoszenia
    }
};

/**
 * Wylicza bieżący stan inicjatywy dla zgłoszenia.
 * @param {object} complaint — zgłoszenie (może zawierać isVoting/isQualified/hasInitiative z usePortalData)
 * @param {object} [idSets] — opcjonalne { voting: [id], qualified: [id], initiative: [id] } z /api/community/map
 * @returns {{ key: string, color: string, isInitiative: boolean }}
 */
export const getInitiativeState = (complaint, idSets) => {
    // 1) Maszyna stanów z panelu cyklu życia (źródło prawdy szczegółów)
    const lifecycle = loadLifecycle(complaint?.id);
    const fromStage = stageToState(lifecycle.stage);
    if (fromStage) {
        return { key: fromStage, color: INITIATIVE_STATE_COLORS[fromStage], isInitiative: true };
    }

    // 2) Sygnały backendu (community/map): głosowanie → nabór → kwalifikacja
    const idNum = Number(complaint?.id);
    const voting = complaint?.isVoting ?? (idSets?.voting?.includes(idNum) ?? false);
    const initiative = complaint?.hasInitiative ?? (idSets?.initiative?.includes(idNum) ?? false);
    const qualified = complaint?.isQualified ?? (idSets?.qualified?.includes(idNum) ?? false);

    if (initiative) {
        // Realna inicjatywa w backendzie → akcja potwierdzona / nabór uczestników
        return { key: INITIATIVE_STATE.CONFIRMED, color: INITIATIVE_STATE_COLORS.APPROVED_EVENT, isInitiative: true };
    }
    if (voting) {
        return { key: INITIATIVE_STATE.VOTING, color: INITIATIVE_STATE_COLORS.VOTING_ACTIVE, isInitiative: true };
    }
    if (qualified) {
        return { key: INITIATIVE_STATE.PENDING_APPROVAL, color: INITIATIVE_STATE_COLORS.PENDING_ADMIN_APPROVAL, isInitiative: true };
    }

    // 3) Zwykłe zgłoszenie bez ruchu inicjatywnego — status z bazy
    const status = complaint?.status ?? 'NEW';
    return {
        key: INITIATIVE_STATE.NO_INITIATIVE,
        color: STATUS_COLORS[status] ?? INITIATIVE_STATE_COLORS.NONE,
        isInitiative: false,
    };
};

/**
 * Etykieta stanu w aktualnym języku. Stany maszyny pokrywają się z kluczami
 * initiative.stages.*, stany backendowe z initiative.badges.*.
 */
export const initiativeStateLabel = (t, state, fallbackStatus) => {
    if (!state?.key) return '';
    // Zwykłe zgłoszenie — etykieta statusu z bazy (identyczna jak wszędzie)
    if (state.key === INITIATIVE_STATE.NO_INITIATIVE) {
        return fallbackStatus ? t(`status.${fallbackStatus}`) : t('initiative.stages.NONE');
    }
    if (state.key === INITIATIVE_STATE.CONFIRMED) return t('initiative.badges.confirmed');
    if (state.key === INITIATIVE_STATE.RECRUITING) return t('initiative.badges.recruiting');
    if (state.key === INITIATIVE_STATE.PENDING_APPROVAL) return t('initiative.badges.pending');
    if (state.key === INITIATIVE_STATE.VOTING) return t('initiative.badges.voting');
    return t(`initiative.stages.${state.key}`);
};

/**
 * Grupa filtrów statusów na stronie /inicjatywy — klucz → predykat.
 */
export const INITIATIVE_FILTER_GROUPS = {
    pending: (s) => s.key === INITIATIVE_STATE.PENDING_APPROVAL,
    voting: (s) => s.key === INITIATIVE_STATE.VOTING,
    recruiting: (s) => s.key === INITIATIVE_STATE.RECRUITING || s.key === INITIATIVE_STATE.CONFIRMED,
    confirmed: (s) => s.key === INITIATIVE_STATE.CONFIRMED || s.key === INITIATIVE_STATE.COMPLETED,
    completed: (s) => s.key === INITIATIVE_STATE.COMPLETED,
};

export default getInitiativeState;
