// Centrum Wrocławia
export const WROCLAW_CENTER = [51.1079, 17.0385];
export const DEFAULT_ZOOM = 13;

// ---------------------------------------------------------------------------
// Podkładka mapy — minimalizm z KOLOROWYMI rzekami i parkami (styl Voyager).
//
// Preferowany: CartoDB Voyager (błękitna Odra, zielone parki, czysty styl):
//   https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png
// UWAGA: anonimowe żądania do Carto od 2026 r. dostają obrazek-zagłuskę
// „API KEY REQUIRED” (HTTP 200, zawsze 2049 B). Dlatego resolveMapTileUrl()
// sonduje jeden kafel Voyagera i w razie zagłuski spada na pełnokolorowe
// kafelki OpenStreetMap (błękitna rzeka + zielone parki), a przy problemach
// sieciowych — na szare Esri Light Gray. Wynik sondy jest cache'owany.
// ---------------------------------------------------------------------------
export const CARTO_VOYAGER_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
export const OSM_STANDARD_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ESRI_LIGHT_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';

export const MAP_TILE_URL = import.meta.env.VITE_TILE_URL ?? CARTO_VOYAGER_URL;

// Atrybucja wspólna dla wszystkich podkładów (Carto / OSM / Esri)
export const MAP_TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>, Tiles &copy; Esri';

// Sonda Carto: kafel centrum Wrocławia (z=13) — zagłuszka ma zawsze ~2049 B.
let tileUrlPromise = null;
export const resolveMapTileUrl = () => {
    if (!tileUrlPromise) {
        tileUrlPromise = (async () => {
            if (import.meta.env.VITE_TILE_URL) return import.meta.env.VITE_TILE_URL;
            try {
                const probe = await fetch('https://a.basemaps.cartocdn.com/rastertiles/voyager/13/4409/2671.png', {
                    signal: AbortSignal.timeout(4000),
                });
                if (probe.ok) {
                    const buf = await probe.arrayBuffer();
                    // prawdziwy kafel Voyagera jest cięższy niż 2 KB; zagłuszka = 2049 B
                    if (buf.byteLength > 2100) return CARTO_VOYAGER_URL;
                }
            } catch { /* brak sieci lub blokada — fallback poniżej */ }
            try {
                const probe = await fetch('https://tile.openstreetmap.org/13/4409/2671.png', {
                    signal: AbortSignal.timeout(4000),
                });
                if (probe.ok) return OSM_STANDARD_URL;
            } catch { /* ostatni fallback poniżej */ }
            return ESRI_LIGHT_URL;
        })();
    }
    return tileUrlPromise;
};

// Ograniczenia zoomu: natywny maksimum 18 (większość podkładów), powyżej
// Leaflet płynnie skaluje kafelki 18. poziomu — nigdy „Map data not yet available”.
export const MAP_MAX_NATIVE_ZOOM = 18;
export const MAP_MAX_ZOOM = 20;
export const MAP_CONTAINER_MAX_ZOOM = 19;

// Kolory markerów według statusu zgłoszenia
export const STATUS_COLORS = {
    NEW: '#1565C0',          // Zgłoszone - niebieski
    ROUTED: '#F57F17',       // Przekazane - pomarańczowy
    IN_PROGRESS: '#00897B',  // W realizacji - morski
    RESOLVED: '#2E7D32',     // Rozwiązane - zielony
    ARCHIVED: '#757575',     // Zarchiwizowane - szary
};

export const STATUS_LABELS = {
    NEW: 'Zgłoszone',
    ROUTED: 'Przekazane',
    IN_PROGRESS: 'W realizacji',
    RESOLVED: 'Rozwiązane',
    ARCHIVED: 'Zarchiwizowane',
};

export const CATEGORIES = [
    'Drogi i chodniki',
    'Oświetlenie',
    'Zieleń miejska',
    'Odpady',
    'Wodociągi i kanalizacja',
    'Bezpieczeństwo',
    'Inne',
];

// Mock zgłoszeń — do zastąpienia przez API
export const MOCK_REPORTS = [
    {
        id: 1,
        title: 'Dziura w jezdni',
        category: 'Drogi i chodniki',
        status: 'w realizacji',
        lat: 51.1079,
        lng: 17.0385,
        description: 'Duża dziura w jezdni na skrzyżowaniu, stanowi zagrożenie.',
        createdAt: '2026-04-10',
    },
    {
        id: 2,
        title: 'Uszkodzona latarnia',
        category: 'Oświetlenie',
        status: 'złożone',
        lat: 51.1134,
        lng: 17.0412,
        description: 'Latarnia nie świeci od tygodnia.',
        createdAt: '2026-04-15',
    },
    {
        id: 3,
        title: 'Połamane drzewo',
        category: 'Zieleń miejska',
        status: 'przyjęte',
        lat: 51.1021,
        lng: 17.0331,
        description: 'Po burzy połamane drzewo blokuje chodnik.',
        createdAt: '2026-04-18',
    },
    {
        id: 4,
        title: 'Przepełniony kosz',
        category: 'Odpady',
        status: 'zakończone',
        lat: 51.1155,
        lng: 17.0298,
        description: 'Kosz przy parku przepełniony od kilku dni.',
        createdAt: '2026-04-01',
    },
    {
        id: 5,
        title: 'Uszkodzony chodnik',
        category: 'Drogi i chodniki',
        status: 'złożone',
        lat: 51.1063,
        lng: 17.0451,
        description: 'Płyty chodnikowe uniesione, niebezpieczne dla pieszych.',
        createdAt: '2026-04-20',
    },
];
