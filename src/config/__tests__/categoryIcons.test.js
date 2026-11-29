import { describe, it, expect } from 'vitest';
import { getCategoryIcon, getStatusIcon, CATEGORY_ICON_MAP } from '../categoryIcons';

describe('categoryIcons — tematyczne ikony kategorii', () => {
    it('mapuje znane kategorie na ikony Lucide', () => {
        expect(getCategoryIcon('roads').Icon).toBe(CATEGORY_ICON_MAP.roads.Icon);
        expect(getCategoryIcon('cleaning').Icon).toBe(CATEGORY_ICON_MAP.cleaning.Icon);
        expect(getCategoryIcon('greenery').Icon).toBe(CATEGORY_ICON_MAP.greenery.Icon);
    });

    it('zwraca fallback dla nieznanej kategorii (bez crashu)', () => {
        const result = getCategoryIcon('nieznana-kategoria');
        expect(result.Icon).toBeTruthy();
        expect(result.color).toBeTruthy();
    });

    it('ikony statusów pokrywają wszystkie statusy mapConfig', () => {
        for (const status of ['NEW', 'ROUTED', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED']) {
            expect(getStatusIcon(status).Icon).toBeTruthy();
        }
    });
});
