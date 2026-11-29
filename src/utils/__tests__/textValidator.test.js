import { describe, it, expect } from 'vitest';
import validateProposal from '../textValidator';

const validForm = {
    title: 'Wspólne sprzątanie skwerku',
    plan: 'Podzielimy się na trzy grupy, zbierzemy śmieci, posadzimy krzewy i posprzątamy alejki.',
    participants: 10,
    place: 'Pod wejściem do parku, ul. Świdnicka',
    dateTime: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    tools: 'rękawice, worki',
};

describe('validateProposal (auto-weryfikacja propozycji inicjatywy)', () => {
    it('akceptuje sensowną propozycję', () => {
        expect(validateProposal(validForm).ok).toBe(true);
    });

    it('odrzuca zbyt krótki plan działania', () => {
        const form = { ...validForm, plan: 'Krótko' };
        const result = validateProposal(form);
        expect(result.ok).toBe(false);
        expect(result.reason).toMatch(/zbyt krótki/i);
    });

    it('odrzuca wulgaryzmy', () => {
        const form = { ...validForm, plan: 'Weźmiemy kurweeee narzędzia i zrobimy to porządnie na miejscu z sąsiadami.' };
        expect(validateProposal(form).ok).toBe(false);
    });

    it('odrzuca spam z powtórzonymi znakami', () => {
        const form = { ...validForm, plan: 'Aaaaaa aaaaaa aaaaaa bbbbbbbbbbbb robota sprzątanie miejsca wspólnie.' };
        expect(validateProposal(form).ok).toBe(false);
    });

    it('odrzuca stop-słowa bez treści', () => {
        const form = { ...validForm, title: 'test testowego działania' };
        expect(validateProposal(form).ok).toBe(false);
    });

    it('odrzuca datę z przeszłości', () => {
        const form = { ...validForm, dateTime: new Date(Date.now() - 24 * 3600 * 1000).toISOString() };
        expect(validateProposal(form).ok).toBe(false);
    });

    it('wymaga miejsca zbiórki', () => {
        const form = { ...validForm, place: '' };
        expect(validateProposal(form).ok).toBe(false);
    });
});
