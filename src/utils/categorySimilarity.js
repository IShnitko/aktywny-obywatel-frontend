// categorySimilarity.js — wykrywanie podobnych kategorii (live fuzzy check).
// Porównujemy nazwę/opis propozycji z istniejącymi kategoriami w bazie:
// podteksty, wspólne słowa kluczowe oraz podobieństwo Dice'go (bigramy).

const STOP_WORDS = new Set([
    'i', 'oraz', 'w', 'na', 'z', 'do', 'od', 'dla', 'przy', 'po', 'o', 'the',
    'przez', 'lub', 'albo', 'tego', 'tej', 'ten', 'to', 'jest', 'są',
]);

// Normalizacja: małe litery, bez polskich znaków diakrytycznych, tylko litery/cyfry/spacje.
export const normalizeText = (text) =>
    (text || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

export const tokenize = (text) =>
    normalizeText(text)
        .split(' ')
        .filter((t) => t.length > 2 && !STOP_WORDS.has(t));

// Podobieństwo Dice'go na bigramach (0…1) — odporne na literówki i odmiany.
export const diceCoefficient = (a, b) => {
    const na = normalizeText(a).replace(/\s/g, '');
    const nb = normalizeText(b).replace(/\s/g, '');
    if (na.length < 2 || nb.length < 2) return na === nb ? 1 : 0;

    const bigramsA = new Map();
    for (let i = 0; i < na.length - 1; i += 1) {
        const gram = na.slice(i, i + 2);
        bigramsA.set(gram, (bigramsA.get(gram) || 0) + 1);
    }
    let overlap = 0;
    for (let i = 0; i < nb.length - 1; i += 1) {
        const gram = nb.slice(i, i + 2);
        const count = bigramsA.get(gram) || 0;
        if (count > 0) {
            bigramsA.set(gram, count - 1);
            overlap += 1;
        }
    }
    return (2 * overlap) / (na.length - 1 + nb.length - 1);
};

const SIMILARITY_THRESHOLD = 0.55;

/**
 * Zwraca listę kategorii podobnych do propozycji.
 * @param {string} name        nazwa nowej kategorii
 * @param {string} description opis/zakres nowej kategorii
 * @param {Array<{id?: string, label?: string, topics?: string[]}>} existing kategorie z bazy
 * @returns {Array<{id: string, label: string, reason: string, score: number}>}
 */
export const findSimilarCategories = (name, description, existing = []) => {
    const proposals = [name, description].filter(Boolean);
    const proposalTokens = new Set([...tokenize(name), ...tokenize(description)]);

    const results = [];
    existing.forEach((category) => {
        if (!category?.label) return;
        const reasons = [];
        let score = 0;

        // 1. Wspólny podtekst w nazwie kategorii
        const normName = normalizeText(category.label);
        proposals.forEach((proposal) => {
            const normProposal = normalizeText(proposal);
            if (normProposal.length >= 4 && (normName.includes(normProposal) || normProposal.includes(normName))) {
                reasons.push(`nazwa „${category.label}” zawiera podobny tekst`);
                score = Math.max(score, 0.9);
            }
        });

        // 2. Wspólne słowa kluczowe z nazwy kategorii lub jej tematów
        const categoryTokens = new Set([
            ...tokenize(category.label),
            ...(category.topics || []).flatMap((topic) => tokenize(topic)),
        ]);
        const shared = [...proposalTokens].filter((t) => categoryTokens.has(t));
        if (shared.length >= 1 && score < 0.9) {
            reasons.push(`wspólne słowa kluczowe: ${shared.slice(0, 4).join(', ')}`);
            score = Math.max(score, Math.min(0.45 + shared.length * 0.2, 0.85));
        }

        // 3. Wysokie podobieństwo bigramowe nazw
        const dice = diceCoefficient(name, category.label);
        if (dice >= SIMILARITY_THRESHOLD && score < 0.9) {
            reasons.push(`bardzo podobna nazwa (${Math.round(dice * 100)}% zgodności)`);
            score = Math.max(score, dice);
        }

        if (score >= 0.45) {
            results.push({
                id: category.id || category.label,
                label: category.label,
                reason: reasons[0] ?? 'podobna nazwa',
                score,
            });
        }
    });

    return results.sort((a, b) => b.score - a.score).slice(0, 3);
};
