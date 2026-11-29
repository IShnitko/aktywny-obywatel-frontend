// textValidator.js — automatyczna weryfikacja tekstu propozycji inicjatywy
// (spec etap 2): stop-słowa, wulgaryzmy (PL/RU/EN), spam (powtórzone znaki),
// minimalna długość i sensowność opisu. Zwraca { ok, reason }.

const MIN_PLAN_LENGTH = 30;

/** Powszechne stop-słowa — wpisy bez treści merytorycznej. */
const STOP_WORDS = ['test', 'testy', 'asap', 'xxx', 'spam', 'hehe', 'haha', 'ble', 'bla', 'qwe', 'asd', 'zxc', 'фыва', 'йцук', 'тест', 'ладно', 'Привет'];

/** Wulgaryzmy / obraźliwe słowa — normalizowane przez usunięcie diakrytyków (pl) i translit (ru). */
const PROFANITY_PATTERNS = [
    // PL
    /kurw/i, /chuj/i, /huj/i, /pizd/i, /jebac/i, /jeba/i, /spierdal/i, /wypierdal/i,
    /skurwy/i, /skurwyson/i, /dziwk/i, /gnoj/i, /debil/i, /kretyn/i, /idiota/i,
    // EN
    /\bfuck/i, /\bshit/i, /\bbitch/i, /\basshole/i, /\bcunt/i, /\bdickhead/i,
    // RU (translit + cyrylica)
    /\bkhuj\b/i, /\bsuka\b/i,
    /[бБ]ля/i, /[хХ][уУ][йЙеe]/, /[пП]изд/, /уеб/, /мудак/i,
];

const normalize = (text) => text
    .toLowerCase()
    .replaceAll('ą', 'a').replaceAll('ć', 'c').replaceAll('ę', 'e')
    .replaceAll('ł', 'l').replaceAll('ń', 'n').replaceAll('ó', 'o')
    .replaceAll('ś', 's').replaceAll('ź', 'z').replaceAll('ż', 'z');

/**
 * Walidator propozycji inicjatywy.
 * @param {{ title, plan, participants, place, dateTime, tools }} form
 * @returns {{ ok: boolean, reason?: string }}
 */
export function validateProposal(form) {
    const title = (form.title || '').trim();
    const plan = (form.plan || '').trim();
    const place = (form.place || '').trim();
    const combined = normalize(`${title} ${plan} ${place} ${form.tools || ''}`);

    if (!title || title.length < 5) {
        return { ok: false, reason: 'Tytuł inicjatywy jest zbyt krótki (min. 5 znaków).' };
    }
    if (plan.length < MIN_PLAN_LENGTH) {
        return { ok: false, reason: `Plan działania jest zbyt krótki — opisz, co i jak zrobimy (min. ${MIN_PLAN_LENGTH} znaków).` };
    }
    if (!place || place.length < 4) {
        return { ok: false, reason: 'Podaj miejsce zbiórki (np. „Pod wejściem do parku, ul. Świdnicka”). ' };
    }
    if (!form.dateTime) {
        return { ok: false, reason: 'Wybierz datę i godzinę akcji.' };
    }
    if (new Date(form.dateTime).getTime() < Date.now()) {
        return { ok: false, reason: 'Data akcji musi być w przyszłości.' };
    }
    if (!form.participants || Number(form.participants) < 1) {
        return { ok: false, reason: 'Podaj, ile osób jest potrzebnych (min. 1).' };
    }

    // Stop-słowa w tytule lub planie (całe słowa)
    const words = combined.split(/\W+/).filter(Boolean);
    const stopHit = words.find((w) => STOP_WORDS.includes(w));
    if (stopHit) {
        return { ok: false, reason: `Wykryto bezsensowne słowo „${stopHit}” — opisz plan konkretnie.` };
    }

    // Wulgaryzmy
    const profanity = PROFANITY_PATTERNS.find((rx) => rx.test(combined));
    if (profanity) {
        return { ok: false, reason: 'System wykrył wulgarne lub obraźliwe treści. Zmień ton opisu i spróbuj ponownie.' };
    }

    // Spam: powtórzone sekwencje znaków (np. „asdfgh”, „aaaaa”, „123123123”)
    if (/(.)\1{5,}/.test(combined)) {
        return { ok: false, reason: 'Wykryto powtórzone znaki (spam). Napisz opis normalnym językiem.' };
    }
    if (/(?:([a-z0-9])\1{2,}){3,}/.test(combined)) {
        return { ok: false, reason: 'Wykryto powtarzalne sekwencje znaków (spam). Opisz plan własnymi słowami.' };
    }

    // Minimalna „sensowność”: różnorodność słów w planie
    const planWords = normalize(plan).split(/\W+/).filter((w) => w.length > 2);
    const unique = new Set(planWords);
    if (planWords.length >= 6 && unique.size < Math.ceil(planWords.length * 0.4)) {
        return { ok: false, reason: 'Plan wygląda na powtarzalne frazy. Sformułuj go inaczej.' };
    }

    return { ok: true };
}

export default validateProposal;
