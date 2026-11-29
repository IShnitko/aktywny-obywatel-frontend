// Treści redakcyjne sekcji strony głównej.
// Statystyki, kategorie i inicjatywy pochodzą z API (usePortalData) —
// tutaj zostają wyłącznie stałe treści portalu (tematy szybkiego zgłoszenia,
// aktualności), które nie są danymi z bazy.

// Sekcja: Aktualne tematy problemowe (skróty do kategorii zgłoszeń)
export const HOT_TOPICS = [
    {
        id: 'podworze-oswietlenie',
        area: 'Mój podwórze',
        title: 'Niesprawne oświetlenie lub uszkodzone elementy na podwórku',
        color: '#0EA5E9',
        soft: '#F0F9FF',
        icon: 'light',
        category: 'lighting',
    },
    {
        id: 'droga-podtopienia',
        area: 'Moja droga',
        title: 'Podtopienia na jezdni lub chodniku',
        color: '#14B8A6',
        soft: '#F0FDFA',
        icon: 'water',
        category: 'water',
    },
    {
        id: 'podworze-odpady',
        area: 'Mój podwórze',
        title: 'Nieuporządkowany teren przydomowy i odpady',
        color: '#F59E0B',
        soft: '#FFFBEB',
        icon: 'waste',
        category: 'cleaning',
    },
];

// Sekcja: Aktualności portalu (treści redakcyjne, nie dane z bazy)
export const NEWS_ITEMS = [
    {
        id: 'nagroda',
        tag: 'MIASTO POMYSŁÓW',
        tagColor: '#14B8A6',
        date: '06.11.2026',
        title: 'Śmiałe inicjatywy – głośne zwycięstwa: nowa nagroda dla naszego portalu!',
        excerpt: 'Portal Aktywny Obywatel zdobył wyróżnienie za angażowanie mieszkańców w rozwój Wrocławia.',
        icon: 'award',
        gradient: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
    },
    {
        id: 'uslugi',
        tag: 'USŁUGI DLA DOMU',
        tagColor: '#F97316',
        date: '30.10.2026',
        title: 'Nowe usługi dla Twojego domu i osiedla',
        excerpt: 'Elektroniczny Dom zyskał trzy nowe moduły: zgłoszenia do administracji, rezerwacja pralni i wizyty serwisowe.',
        icon: 'home',
        gradient: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
    },
    {
        id: 'poradnik',
        tag: 'PORADNIK',
        tagColor: '#1E3A8A',
        date: '28.10.2026',
        title: 'Jak szybko zgłosić awarię oświetlenia we Wrocławiu: instrukcja krok po kroku',
        excerpt: 'Od wyboru kategorii po śledzenie statusu — kompletny przewodnik zgłaszania zepsutych latarni.',
        icon: 'guide',
        gradient: 'linear-gradient(135deg, #1E3A8A 0%, #0F172A 100%)',
    },
];
