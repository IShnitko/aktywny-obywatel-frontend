import { describe, it, expect, beforeEach } from 'vitest';
import {
    STAGES, emptyState, loadLifecycle, saveLifecycle, isOfficeAccount, voteOutcome,
} from '../initiativeLifecycle';

describe('initiativeLifecycle — stan 6-etapowego cyklu', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('świeże zgłoszenie zaczyna od etapu NONE', () => {
        expect(loadLifecycle(42).stage).toBe(STAGES.NONE);
    });

    it('zapis i odczyt stanu działa (persist per complaintId)', () => {
        const state = { ...emptyState(), stage: STAGES.VOTING_ACTIVE, votes: { tak: 5, nie: 1 } };
        saveLifecycle(42, state);
        expect(loadLifecycle(42).stage).toBe(STAGES.VOTING_ACTIVE);
        expect(loadLifecycle(42).votes.tak).toBe(5);
        // inna inicjatywa nie widzi tego stanu
        expect(loadLifecycle(7).stage).toBe(STAGES.NONE);
    });

    it('isOfficeAccount rozpoznaje admina i moderatora', () => {
        expect(isOfficeAccount({ role: 'admin' })).toBe(true);
        expect(isOfficeAccount({ role: 'moderator' })).toBe(true);
        expect(isOfficeAccount({ role: 'user' })).toBe(false);
        expect(isOfficeAccount(null)).toBe(false);
    });

    it('voteOutcome: kworum i przewaga Tak zatwierdza', () => {
        expect(voteOutcome({ tak: 3, nie: 1 })).toBe('approved');
        expect(voteOutcome({ tak: 10, nie: 0 })).toBe('approved');
    });

    it('voteOutcome: brak kworum nie zatwierdza', () => {
        expect(voteOutcome({ tak: 2, nie: 0 })).toBe('pending');
        expect(voteOutcome({ tak: 1, nie: 3 })).toBe('pending');
        expect(voteOutcome({ tak: 0, nie: 0 })).toBe(null);
    });
});
