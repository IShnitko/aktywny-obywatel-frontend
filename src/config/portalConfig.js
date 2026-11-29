// portalConfig.js — publiczny white-label konfiguracja portalu (bez sekretów).
// Dane operatora, kontakt i metadane dostępności w jednym miejscu, żeby portal
// można było wdrożyć pod innym marką bez zmian w komponentach.
// Nadpisanie wdrożenia: zmienne VITE_* (np. VITE_PORTAL_NAME, VITE_CONTACT_EMAIL).
// Sekrety (API keys, JWT) tu NIE trafiają — tylko dane przeznaczone do publikacji.

const env = import.meta.env ?? {};

export const portalConfig = {
    // Nazwa i domena portalu (white-label)
    name: env.VITE_PORTAL_NAME || 'Aktywny Obywatel',
    url: env.VITE_PORTAL_URL || 'https://www.aktywnyobywatel.pl',

    // Operator serwisu (podmiot zapewniający dostępność cyfrową)
    operator: {
        name: env.VITE_OPERATOR_NAME || 'Urząd Miasta Wrocławia',
        address: env.VITE_OPERATOR_ADDRESS || 'pl. Nowy Ratusz 1-2, 50-630 Wrocław',
    },

    // Kontakt do obsługi dostępności i opinii użytkowników
    contact: {
        email: env.VITE_CONTACT_EMAIL || 'kontakt@aktywnyobywatel.pl',
        phone: env.VITE_CONTACT_PHONE || '+48 71 777 71 71',
        // Godziny obsługi — informacja wymagana przy procedurze „bez barier”
        hours: env.VITE_CONTACT_HOURS || 'poniedziałek–piątek, 8:00–16:00',
    },

    // Metadane deklaracji dostępności (ustawa z 4 kwietnia 2019 r. o dostępności cyfrowej)
    a11y: {
        // Data publikacji portalu i ostatnia aktualizacja deklaracji (ISO 8601)
        published: env.VITE_A11Y_PUBLISHED || '2026-01-15',
        updated: env.VITE_A11Y_UPDATED || '2026-11-19',
        // Data sporządzenia oświadczenia
        statementDate: env.VITE_A11Y_STATEMENT_DATE || '2026-11-19',
        // Sposób sporządzenia: 'self' (samoocena) | 'external' (audyt podmiotu zewnętrznego)
        statementMethod: 'self',
        // Link do raportu audytu (jeśli statementMethod = 'external')
        auditReportUrl: '',
    },

    // Strefy geograficzne portalu (miasto wdrożenia — używa też mapa i geokodowanie)
    city: {
        name: env.VITE_CITY_NAME || 'Wrocław',
        center: [51.1079, 17.0385],
    },
};

export default portalConfig;
