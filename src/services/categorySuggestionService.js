// categorySuggestionService.js — propozycje nowych kategorii od mieszkańców.
// Backend nie ma jeszcze endpointu propozycji kategorii, więc stosujemy podejście
// hybrydowe: stan przechowywany lokalnie (localStorage), a przy zatwierdzeniu
// próbujemy zapisać kategorię przez API — gdy backend ją udostępni, zadziała od razu.
import api from '../config/api';

const STORAGE_KEY = 'ao_category_suggestions';

export const SUGGESTION_STATUS = {
    PENDING_APPROVAL: 'PENDING_APPROVAL',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
};

const readAll = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeAll = (items) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    // wyślij zdarzenie, aby panele moderacji odświeżyły się w innych widokach
    window.dispatchEvent(new CustomEvent('ao-category-suggestions-changed'));
};

export const categorySuggestionService = {
    /** Wszystkie propozycje (każda ma status PENDING_APPROVAL / APPROVED / REJECTED). */
    async getAll() {
        return readAll();
    },

    /** Propozycje oczekujące na decyzję administratora. */
    async getPending() {
        return readAll().filter((s) => s.status === SUGGESTION_STATUS.PENDING_APPROVAL);
    },

    /** Zatwierdzone kategorie, które wyświetlamy obok kategorii z bazy. */
    async getApproved() {
        return readAll().filter((s) => s.status === SUGGESTION_STATUS.APPROVED);
    },

    /** Nowa propozycja mieszkańca — od razu w kolejce do moderacji. */
    async submit({ name, description, authorEmail, authorName }) {
        const suggestion = {
            id: `sugg-${Date.now()}`,
            name: name.trim(),
            description: description.trim(),
            authorEmail: authorEmail || null,
            authorName: authorName || authorEmail || 'Mieszkaniec',
            status: SUGGESTION_STATUS.PENDING_APPROVAL,
            createdAt: new Date().toISOString(),
            decidedAt: null,
            decidedBy: null,
            rejectReason: null,
        };
        writeAll([...readAll(), suggestion]);
        return suggestion;
    },

    /**
     * Zatwierdzenie przez administratora: próbujemy utworzyć kategorię w bazie
     * (endpoint /api/complaints/categories). Jeśli backend jeszcze go nie ma —
     * kategoria zostaje aktywna lokalnie i wyświetla się na stronie głównej.
     */
    async approve(id, overrides = {}) {
        const items = readAll();
        const index = items.findIndex((s) => s.id === id);
        if (index === -1) throw new Error('Nie znaleziono propozycji');

        const suggestion = { ...items[index], ...overrides };
        let syncedWithDb = false;
        try {
            await api.post('/api/complaints/categories', {
                id: suggestion.id,
                label: suggestion.name,
                topics: [],
            });
            syncedWithDb = true;
        } catch {
            // Backend nie udostępnia jeszcze tworzenia kategorii — status lokalny
            syncedWithDb = false;
        }

        items[index] = {
            ...suggestion,
            status: SUGGESTION_STATUS.APPROVED,
            decidedAt: new Date().toISOString(),
        };
        writeAll(items);
        return { ...items[index], syncedWithDb };
    },

    /** Odrzucenie propozycji z powodem. */
    async reject(id, reason = '') {
        const items = readAll();
        const index = items.findIndex((s) => s.id === id);
        if (index === -1) throw new Error('Nie znaleziono propozycji');
        items[index] = {
            ...items[index],
            status: SUGGESTION_STATUS.REJECTED,
            rejectReason: reason,
            decidedAt: new Date().toISOString(),
        };
        writeAll(items);
        return items[index];
    },

    /** Nasłuch na zmiany (EventEmitter-lesson lite). */
    subscribe(listener) {
        const handler = () => listener();
        window.addEventListener('ao-category-suggestions-changed', handler);
        return () => window.removeEventListener('ao-category-suggestions-changed', handler);
    },
};
