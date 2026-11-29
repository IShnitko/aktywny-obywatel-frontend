// demoSeeder.js — SEEDER-MERGER demonstracyjny (frontend, localStorage).
// Uzupełnia maszynę stanów inicjatyw (`ao_initiative_<id>`) stanami scenariuszy
// S2–S5 zasianych w bazie (SQL seed): oczekujące na zgodę urzędu, aktywne
// głosowania, zbiórka uczestników, potwierdzone akcje i zakończone inicjatywy
// z raportem „BYŁO / STAŁO SIĘ”. Uzupełnia też propozycje nowych kategorii
// (ao_category_suggestions) oczekujące na decyzję administratora.
//
// Uruchamiany jednorazowo na starcie aplikacji (main.jsx) — flaga
// `ao_demo_seed_v3` gwarantuje brak duplikatów; istniejące stany użytkownika
// dla zgłoszeń spoza scenariusza pozostają nietknięte.
import { STAGES } from '../utils/initiativeLifecycle';

const SEED_FLAG = 'ao_demo_seed_v3';

const at = (daysFromNow, hour = 10) => {
    const d = new Date(Date.now() + daysFromNow * 86400000);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
};

const attUrl = (id) => `/api/complaints/attachments/${id}/download`;

// Współuczestnicy — realni mieszkańcy z bazy (users 1–6, 12–13, 18–19)
const P = {
    anna: { email: 'anna.e2e@aktywnyobywatel.pl', name: 'Anna K.' },
    m1: { email: 'mieszkaniec1.e2e@aktywnyobywatel.pl', name: 'M1 M.' },
    m2: { email: 'mieszkaniec2.e2e@aktywnyobywatel.pl', name: 'M2 S.' },
    m3: { email: 'mieszkaniec3.e2e@aktywnyobywatel.pl', name: 'M3 D.' },
    m4: { email: 'mieszkaniec4.e2e@aktywnyobywatel.pl', name: 'M4 P.' },
    m5: { email: 'mieszkaniec5.e2e@aktywnyobywatel.pl', name: 'M5 T.' },
    marek: { email: 'org.1794500013@e2e.aktywnyobywatel.pl', name: 'Marek W.' },
    zofia: { email: 'wf55.1794500028@e2e.aktywnyobywatel.pl', name: 'Zofia B.' },
};

const joined = (people, daysAgo) => people.map((p, i) => ({
    ...p,
    joinedAt: at(-daysAgo + (i % 3), 9 + i),
    checkedIn: false,
    checkInMethod: null,
    presentByOrganizer: false,
}));

const checked = (people, daysAgo) => joined(people, daysAgo).map((p, i) => ({
    ...p,
    checkedIn: i < people.length - 1,
    checkInMethod: i % 2 === 0 ? 'geo' : 'code',
}));

// ---------------------------------------------------------------------------
// Scenariusze S2: (complaintId → stan maszyny)
// ---------------------------------------------------------------------------
const BASE_INITIATIVES = {
    // OCZEKUJE NA ZGODĘ URZĘDU (PROPONOWANA w backendzie) — 3 szt.
    41: {
        stage: STAGES.PENDING_ADMIN_APPROVAL,
        autoVerdict: 'PASSED',
        proposal: {
            title: 'Zielony skwer przy Dormanowie — wspólne nasadzenia',
            plan: '1) Usuwamy chwasty i śmieci z całego skweru.\n2) Sadzimy 60 bylin (jeżówki, lawendy) przekazanych przez ZZM.\n3) Obsypujemy korę i ustawiamy ławeczkę z palet.\n4) Wspólny obiad sąsiedzki na zakończenie.',
            participants: 8,
            place: 'Skwer przy ul. Dormanowie (wejście od strony kamienicy nr 3)',
            dateTime: at(14, 10),
            tools: 'rękawice, szpadel, konewki — resztę zapewnia ZZM',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    42: {
        stage: STAGES.PENDING_ADMIN_APPROVAL,
        autoVerdict: 'PASSED',
        proposal: {
            title: 'Wspólna akcja: wysypisko przy Kormoranów',
            plan: '1) Segregujemy opony, gruz i gabaryty na 3 stosy.\n2) Opony — punkt PSZOK, gruz — kontener od Ekosystemu.\n3) Zasadzamy żywopłot, aby miejsce nie wróciło.\n4) Dokumentujemy stan przed/po dla portalu.',
            participants: 10,
            place: 'Parking przy ul. Kormoranów 2',
            dateTime: at(18, 9),
            tools: 'rękawice robocze, liny, taczka',
            organizerName: 'Zofia B.',
            organizerEmail: P.zofia.email,
        },
        backendInitiativeId: null,
    },
    43: {
        stage: STAGES.PENDING_ADMIN_APPROVAL,
        autoVerdict: 'PASSED',
        proposal: {
            title: 'Uporządkowanie rowu przy Lingara',
            plan: '1) Wyjmujemy zanieczyszczenia z brzegu (2 godziny).\n2) Sadzimy irgi i wierzbki na odcinku 40 m.\n3) Uzgadniamy z Wodami Polskimi szerokość pasa roboczego.',
            participants: 6,
            place: 'Brzeg rowu przy ul. Lingara 8',
            dateTime: at(12, 9),
            tools: 'grabie, rękawice, worki',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },

    // GŁOSOWANIE W TOKU (konsultacje OPEN w backendzie) — 4 szt.
    44: {
        stage: STAGES.VOTING_ACTIVE,
        votes: { tak: 9, nie: 2 },
        proposal: {
            title: 'Wspólne malowanie ławek na Bulwarze Włostowica',
            plan: 'Piaskowanie rdzy, podkład i dwie warstwy farby antygraf (RAL 6026). Osłonięcie chodnika folią.',
            participants: 10,
            place: 'Bulwar Piotra Włostowica — ławki między mostami',
            dateTime: at(9, 9),
            tools: 'farba i podkład od ZZM, pędzle własne',
            organizerName: 'M2 S.',
            organizerEmail: P.m2.email,
        },
        backendInitiativeId: null,
    },
    45: {
        stage: STAGES.VOTING_ACTIVE,
        votes: { tak: 6, nie: 1 },
        proposal: {
            title: 'Sadzenie tulipanów przy Ołtaszynie — Square in Bloom',
            plan: '400 cebulek tulipanów od ZZM — rabaty przy pętli. Sadzimy w rzędach co 12 cm.',
            participants: 12,
            place: 'Pętla Ołtaszyn, rabaty przy wyjeździe',
            dateTime: at(8, 10),
            tools: 'cebule od ZZM, małe łopatki własne',
            organizerName: 'M4 P.',
            organizerEmail: P.m4.email,
        },
        backendInitiativeId: null,
    },
    46: {
        stage: STAGES.VOTING_ACTIVE,
        votes: { tak: 10, nie: 0 },
        proposal: {
            title: 'Wielkie sprzątanie nabrzeża Odry na Ołbinie',
            plan: '3 zespoły po 5 osób: strefa A (sitowie), B (brzeg), C (kajak). Chwytaki i worki 120 l od Ekosystemu.',
            participants: 15,
            place: 'Nabrzeże Słowackiego — schody do wody',
            dateTime: at(7, 9),
            tools: 'chwytaki, worki, rękawice — od Ekosystemu; kajaki: 2 szt. od mieszkańców',
            organizerName: 'M3 D.',
            organizerEmail: P.m3.email,
        },
        backendInitiativeId: null,
    },
    47: {
        stage: STAGES.VOTING_ACTIVE,
        votes: { tak: 6, nie: 1 },
        proposal: {
            title: 'Odśnieżanie chodników przy szkole na Kłokoczyckiej',
            plan: 'Rodzicelska akcja cotygodniowa w zimie: łopaty + piasek. Start przy pierwszych opadach.',
            participants: 12,
            place: 'Kłokoczycka 95 — odcinek przy szkole',
            dateTime: at(11, 8),
            tools: 'łopaty (6 szt. z każdej klasy), piasek od Zarządu Osiedla',
            organizerName: 'M5 T.',
            organizerEmail: P.m5.email,
        },
        backendInitiativeId: null,
    },

    // ZBIERANIE UCZESTNIKÓW — 4 szt. (initiative ZBIERANIE_UCZESTNIKOW)
    48: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: joined([P.m1, P.m2, P.m3, P.m4], 4),
        rollCall: false,
        checkInCode: '415287',
        proposal: {
            title: 'Sprzątanie podwórka przy Różanej 7',
            plan: 'Koszenie, worki, nowa murawa. Po pracy grill dla wolontariuszy.',
            participants: 10,
            place: 'Podwórko przy ul. Różanej 7',
            dateTime: at(5, 10),
            tools: 'kosiarka (M1), worki i rękawice od Ekosystemu',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    49: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: joined([P.m3, P.m6 ?? P.m5, P.anna], 3),
        rollCall: false,
        checkInCode: '907443',
        proposal: {
            title: 'Malowanie przystanku Popowice',
            plan: 'Oczyszczenie słupków, malowanie farbą renowacyjną, czyszczenie szybu wiaty.',
            participants: 8,
            place: 'Przystanek Popowicka 10',
            dateTime: at(9, 9),
            tools: 'farba 6 l, wałki, taśmy',
            organizerName: 'Marek W.',
            organizerEmail: 'org.1794500538@e2e.aktywnyobywatel.pl',
        },
        backendInitiativeId: null,
    },
    50: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: joined([P.m1, P.m2, P.m4, P.m5, P.anna], 3),
        rollCall: false,
        checkInCode: '263918',
        proposal: {
            title: 'Koszenie zarośli przy torach Gajowice',
            plan: 'Koszenie w pasie pieszym (nie w torach!), wywóz do PSZOK.',
            participants: 12,
            place: 'Gajowicka 120 — pas pieszy',
            dateTime: at(7, 9),
            tools: 'sickły, worki wielkogabarytowe',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    51: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: joined([P.m1, P.m6 ?? P.zofia], 2),
        rollCall: false,
        checkInCode: '738452',
        proposal: {
            title: 'Remont ścieżki Osobowice',
            plan: 'Wypełnienie wyrw żwirem, ubicie, drenaż przyborowy na 2 odcinkach.',
            participants: 6,
            place: 'Ścieżka przy lesie Osobowickim',
            dateTime: at(10, 9),
            tools: 'żwir 2 t (fundacja), łopaty, ubijaki',
            organizerName: 'Marek W.',
            organizerEmail: 'org.1794500538@e2e.aktywnyobywatel.pl',
        },
        backendInitiativeId: null,
    },

    // POTWIERDZONA / W TRAKCIE — 3 szt.
    52: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: checked([P.m1, P.m2, P.m3, P.m4, P.m5, P.zofia, P.anna], 2),
        rollCall: true,
        checkInCode: '518403',
        proposal: {
            title: 'Wielka akcja sprzątania Wyspy Słodowej',
            plan: 'Strefy A/B/C, chwytaki dziecięce dostępne, grill na koniec.',
            participants: 25,
            place: 'Wyspa Słodowa — brzeg zachodni',
            dateTime: at(4, 10),
            tools: 'chwytaki, worki 120 l, rękawice — 40 szt. od Ekosystemu',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    53: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: checked([P.m3, P.m4, P.m5], 2),
        rollCall: false,
        checkInCode: '609731',
        proposal: {
            title: 'Odświeżenie placu zabaw Ołtaszyn',
            plan: 'Szlifowanie, malowanie urządzeń farbą renowacyjną, graffiti off.',
            participants: 10,
            place: 'Plac zabaw Ołtaszyn, Budziwojska 12',
            dateTime: at(6, 9),
            tools: 'farba 8 l, papier ścierny',
            organizerName: 'Marek W.',
            organizerEmail: 'org.1794500538@e2e.aktywnyobywatel.pl',
        },
        backendInitiativeId: null,
    },
    54: {
        stage: STAGES.APPROVED_EVENT,
        closedReason: 'approved',
        participants: checked([P.m1, P.m3, P.m5], 1),
        rollCall: true,
        checkInCode: '812264',
        proposal: {
            title: 'Montaż tablic edukacyjnych na Bulwarach',
            plan: '5 tablic o ptakach Odry montowanych na słupkach bulwaru (zgoda ZZM).',
            participants: 8,
            place: 'Bulwary — przystanek przy moście Zwierzynieckim',
            dateTime: at(0, 11),
            tools: 'wkrętarki, kołki — od organizatora',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },

    // ZAKOŃCZONA z raportem BYŁO / STAŁO SIĘ — 5 szt.
    55: {
        stage: STAGES.COMPLETED,
        closedReason: 'approved',
        participants: checked([P.m1, P.m2, P.m3, P.m4, P.m5, P.zofia], 11),
        report: {
            description: 'Poręcze odmalowane dwiema warstwami farby antykorozyjnej. 9 wolontariuszy pracowało w dwie soboty — efekt potwierdzony przez urząd.',
            photoUrls: [attUrl(16)], // STAŁO SIĘ — Ostrów Tumski po renowacji (Commons)
        },
        proposal: {
            title: 'Odmalowanie poręczy mostku Tumskiego',
            plan: 'Szlif rdzy, podkład, 2 warstwy farby.',
            participants: 8,
            place: 'Mostek Tumski',
            dateTime: at(-10, 9),
            tools: 'farba od ZZM',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    56: {
        stage: STAGES.COMPLETED,
        closedReason: 'approved',
        participants: checked([P.anna, P.m1, P.m2, P.m3, P.m4, P.m5, P.zofia], 13),
        report: {
            description: '62 worki odpadów zebrane w 3 godziny przez 27 osób. Recykling: 14 przedmiotów. Park oddany mieszkańcom.',
            photoUrls: [attUrl(18)], // STAŁO SIĘ — Park Południowy (fontanny, Commons)
        },
        proposal: {
            title: 'Wielkie sprzątanie Parku Południowego po piknikach',
            plan: '4 strefy: fontanny, alejka główna, plac zabaw, parking.',
            participants: 20,
            place: 'Park Południowy — alejka główna',
            dateTime: at(-12, 10),
            tools: 'worki, chwytaki od Ekosystemu',
            organizerName: 'Marek W.',
            organizerEmail: 'org.1794500538@e2e.aktywnyobywatel.pl',
        },
        backendInitiativeId: null,
    },
    57: {
        stage: STAGES.COMPLETED,
        closedReason: 'approved',
        participants: checked([P.m1, P.m4, P.m6 ?? P.zofia], 15),
        report: {
            description: 'Wywieziono 2.5 tony odpadów (gruz, opony, meble). Teren zabezpieczony, WIOŚ poinformowany o źródle.',
            photoUrls: [attUrl(20)], // STAŁO SIĘ — czysty park (Commons)
        },
        proposal: {
            title: 'Wywiezienie dzikiego wysypiska na Ołbinie',
            plan: 'Sortowanie, kontener od Ekosystemu, zasianie trawy.',
            participants: 10,
            place: 'Garaże Ołbińska 20',
            dateTime: at(-14, 9),
            tools: 'rękawice, taczki, liny',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
    58: {
        stage: STAGES.COMPLETED,
        closedReason: 'approved',
        participants: checked([P.m3, P.m5, P.m6 ?? P.anna], 10),
        report: {
            description: '300 nowych bylin, dwie ławki po renowacji, odmalowane oparcia. Zieleńec wrócił do mieszkańców.',
            photoUrls: [attUrl(22)], // STAŁO SIĘ — jesienno-zimowa oaza (Commons)
        },
        proposal: {
            title: 'Renowacja zieleńca przy Filii Fabryczna',
            plan: 'Nasadzenia, renowacja ławek, malowanie oparć.',
            participants: 8,
            place: 'Filia Fabryczna, Legnicka 55',
            dateTime: at(-9, 10),
            tools: 'byliny od ZZM, narzędzia własne',
            organizerName: 'Marek W.',
            organizerEmail: 'org.1794500538@e2e.aktywnyobywatel.pl',
        },
        backendInitiativeId: null,
    },
    59: {
        stage: STAGES.COMPLETED,
        closedReason: 'approved',
        participants: checked([P.m1, P.m2, P.m3, P.m4, P.m5], 12),
        report: {
            description: 'Koryto oczyszczone na 300 m, przepust drożny. Wody Polskie potwierdziły odbiór zadania.',
            photoUrls: [attUrl(24)], // STAŁO SIĘ — bulwar Piotra Włostowica (Commons)
        },
        proposal: {
            title: 'Czyszczenie rowów melioracyjnych przy Sołtysowicach',
            plan: 'Wykoszenie brzegów, wyjęcie zatorów, przepust drożny.',
            participants: 12,
            place: 'Sołtysowicka 140 — rów',
            dateTime: at(-11, 9),
            tools: 'grabie, widły, worki',
            organizerName: 'Marek W.',
            organizerEmail: P.marek.email,
        },
        backendInitiativeId: null,
    },
};

// Propozycje nowych kategorii od mieszkańców — czekają na decyzję ADMINA
const CATEGORY_PROPOSALS = [
    {
        id: 'prop-1',
        label: 'Schody i pochylnie publiczne',
        description: 'Zniszczone stopnie, brak pochylnej, oświetlenie klatek schodowych zewnętrznych.',
        proposedByEmail: P.m2.email,
        proposedByName: 'M2 S.',
        status: 'PENDING_APPROVAL',
        createdAt: at(-3, 12),
    },
    {
        id: 'prop-2',
        label: 'Woda pitna w przestrzeni publicznej',
        description: 'Pijalne wodne i studzienki miejskie: uszkodzenia, brak konserwacji, jakość.',
        proposedByEmail: P.m4.email,
        proposedByName: 'M4 P.',
        status: 'PENDING_APPROVAL',
        createdAt: at(-2, 15),
    },
    {
        id: 'prop-3',
        label: 'Parkingi Park&Ride',
        description: 'Szuflady, bariery, oświetlenie i oznakowanie na park&ride MPK.',
        proposedByEmail: P.m5.email,
        proposedByName: 'M5 T.',
        status: 'PENDING_APPROVAL',
        createdAt: at(-1, 9),
    },
];

/** Uruchom seeder-merger (idempotentny — flaga ao_demo_seed_v3). */
export const runDemoSeeder = () => {
    if (typeof window === 'undefined' || window.__aoDemoSeeded) return;
    try {
        if (localStorage.getItem(SEED_FLAG) === '1') {
            window.__aoDemoSeeded = true;
            return;
        }

        // 1) Stany inicjatyw S2 (nadpisujemy tylko scenariuszowe zgłoszenia)
        Object.entries(BASE_INITIATIVES).forEach(([complaintId, state]) => {
            const key = `ao_initiative_${complaintId}`;
            localStorage.setItem(key, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
        });

        // 2) Propozycje kategorii — dopisz, jeśli zbiór jest pusty
        const existing = localStorage.getItem('ao_category_suggestions');
        if (!existing || JSON.parse(existing || '[]').length === 0) {
            localStorage.setItem('ao_category_suggestions', JSON.stringify(CATEGORY_PROPOSALS));
            window.dispatchEvent(new Event('ao-category-suggestions-changed'));
        }

        localStorage.setItem(SEED_FLAG, '1');
        window.__aoDemoSeeded = true;
        console.info('[demoSeeder] Scenariusze S1–S5 zasiane (inicjatywy + propozycje kategorii).');
    } catch (err) {
        console.warn('[demoSeeder] Nie udało się zasiać danych demo:', err);
    }
};

export default runDemoSeeder;
