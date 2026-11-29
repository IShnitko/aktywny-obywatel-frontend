// categoryFallbackPhotos.js — tematyczne, realistyczne zdjęcia-zamienniki
// dla zgłoszeń, które nie mają jeszcze wgranego pliku w bazie (starsze rekordy).
// Silnik SVG (data URI) rysuje fotoplastykę Wrocławia: panorama kamienic,
// niebo w gradencie i przedmiot konkretnej kategorii na pierwszym planie.
// Scena deterministycznie różnicuje się per zgłoszenie (seed = id), więc
// karty obok siebie nie wyglądają identycznie.

const W = 800;
const H = 450;

const svgUri = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// Deterministyczny pseudolosowy generator na podstawie seeda
const rngFor = (seed) => {
    let s = (Number(seed) || 1) * 9301 + 49297;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
};

const SKY_PRESETS = [
    { top: '#7DD3FC', bottom: '#FDE9C8' },  // poranek
    { top: '#93C5FD', bottom: '#FEF3C7' },  // dzień
    { top: '#60A5FA', bottom: '#E0F2FE' },  // jasny dzień
    { top: '#A5B4FC', bottom: '#FBCFE8' },  // zachód
];

// Panorama kamienic wrocławskiego rynku — generowana losowo, ale stabilnie per seed
const cityscape = (rng, baseY, palette) => {
    let x = -10;
    let out = '';
    while (x < W + 20) {
        const w = 60 + rng() * 90;
        const h = 70 + rng() * 110;
        const color = palette[Math.floor(rng() * palette.length)];
        out += `<rect x="${x.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${color}"/>`;
        // dach — trójkąt lub prostokąt
        if (rng() > 0.45) {
            out += `<path d="M${x.toFixed(1)} ${(baseY - h).toFixed(1)} L${(x + w / 2).toFixed(1)} ${(baseY - h - 22 - rng() * 26).toFixed(1)} L${(x + w).toFixed(1)} ${(baseY - h).toFixed(1)} Z" fill="${color}" opacity="0.9"/>`;
        }
        // okna
        const cols = Math.max(1, Math.floor(w / 26));
        const rows = Math.max(1, Math.floor(h / 38));
        for (let c = 0; c < cols; c += 1) {
            for (let r = 0; r < rows; r += 1) {
                if (rng() > 0.35) {
                    out += `<rect x="${(x + 10 + c * 26).toFixed(1)}" y="${(baseY - h + 14 + r * 38).toFixed(1)}" width="11" height="16" fill="#FFFFFF" opacity="${(0.35 + rng() * 0.4).toFixed(2)}"/>`;
                }
            }
        }
        x += w + 6;
    }
    return out;
};

const asphalt = (y, tint = '#8D8D93') => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="${tint}"/>
    <rect y="${y}" width="${W}" height="10" fill="#A3A3A8"/>
`;

const FRAME = `width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"`;

/** Główny silnik: scena miasta + obiekt kategorii na pierwszym planie. */
const buildScene = (seed, foreground, skyIndex) => {
    const rng = rngFor(seed);
    const sky = SKY_PRESETS[skyIndex % SKY_PRESETS.length];
    const baseY = 300;
    const palette = ['#D6CFC4', '#C9BFB1', '#B7A99A', '#A99A8C', '#CBB9A6'];
    return `<svg ${FRAME}>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${sky.top}"/>
        <stop offset="1" stop-color="${sky.bottom}"/>
      </linearGradient>
      <radialGradient id="sun" cx="0.78" cy="0.24" r="0.5">
        <stop offset="0" stop-color="#FFF7C2" stop-opacity="0.95"/>
        <stop offset="1" stop-color="#FFF7C2" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <rect width="${W}" height="${H}" fill="url(#sun)"/>
    ${cityscape(rng, baseY, palette)}
    ${foreground(rng, baseY)}
  </svg>`;
};

// ---------------------------------------------------------------------------
// Pierwszy plan — po jednym obiekcie na kategorię
// ---------------------------------------------------------------------------

const potholeScene = (rng, y) => `
    ${asphalt(y)}
    <ellipse cx="${(240 + rng() * 320).toFixed(0)}" cy="${(y + 70).toFixed(0)}" rx="120" ry="34" fill="#3F3F46"/>
    <ellipse cx="${(240 + rng() * 320).toFixed(0)}" cy="${(y + 74).toFixed(0)}" rx="92" ry="22" fill="#27272A"/>
    <ellipse cx="${(200 + rng() * 120).toFixed(0)}" cy="${(y + 120).toFixed(0)}" rx="46" ry="12" fill="#52525B"/>
    <path d="M0 ${y + 40} q140 -14 260 0 q150 16 280 2 q140 -12 260 4" stroke="#71717A" stroke-width="5" fill="none" opacity="0.7"/>
`;

const roadworksScene = (rng, y) => `
    ${asphalt(y, '#948F86')}
    <path d="M${(90 + rng() * 80).toFixed(0)} ${y + 30} L${(150 + rng() * 80).toFixed(0)} ${y + 120} L${(60 + rng() * 60).toFixed(0)} ${y + 120} Z" fill="#F97316" stroke="#FFFFFF" stroke-width="6"/>
    <path d="M${(430 + rng() * 120).toFixed(0)} ${y + 40} L${(490 + rng() * 120).toFixed(0)} ${y + 130} L${(400 + rng() * 60).toFixed(0)} ${y + 130} Z" fill="#F97316" stroke="#FFFFFF" stroke-width="6"/>
    <rect x="${(560 + rng() * 60).toFixed(0)}" y="${y + 55}" width="120" height="60" rx="8" fill="#EA580C" transform="rotate(-6 ${(560 + rng() * 60).toFixed(0)} ${y + 55})"/>
    <circle cx="${(380 + rng() * 160).toFixed(0)}" cy="${(y + 95).toFixed(0)}" r="26" fill="#FDBA74" opacity="0.85"/>
`;

const lampScene = (rng, y, night = false) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="${night ? '#1E293B' : '#7A9AA8'}"/>
    <rect x="${(430 + rng() * 60).toFixed(0)}" y="${y - 250}" width="16" height="${250 + 60}" fill="#334155"/>
    <path d="M${(430 + rng() * 60).toFixed(0)} ${y - 250} q60 -10 76 26" stroke="#334155" stroke-width="14" fill="none" stroke-linecap="round"/>
    <ellipse cx="${(430 + rng() * 60 + 62).toFixed(0)}" cy="${y - 218}" rx="26" ry="12" fill="${night ? '#FDE68A' : '#E2E8F0'}"/>
    ${night ? `<path d="M${(430 + rng() * 60 + 62).toFixed(0)} ${y - 210} L${(430 + rng() * 60 + 62).toFixed(0) - 90} ${y + 90} L${(430 + rng() * 60 + 62).toFixed(0) + 90} ${y + 90} Z" fill="#FDE68A" opacity="0.28"/>` : ''}
    ${night ? `<circle cx="${(150 + rng() * 120).toFixed(0)}" cy="${(y - 160).toFixed(0)}" r="2" fill="#E2E8F0" opacity="0.8"/>` : ''}
`;

const trashScene = (rng, y) => `
    ${asphalt(y, '#9AA0A6')}
    <rect x="${(120 + rng() * 80).toFixed(0)}" y="${y - 105}" width="120" height="112" rx="10" fill="#155E75"/>
    <rect x="${(120 + rng() * 80).toFixed(0)}" y="${y - 120}" width="130" height="16" rx="7" fill="#0E7490"/>
    <ellipse cx="${(400 + rng() * 160).toFixed(0)}" cy="${y + 12}" rx="60" ry="20" fill="#57534E"/>
    <ellipse cx="${(470 + rng() * 120).toFixed(0)}" cy="${y - 16}" rx="52" ry="30" fill="#78716C"/>
    <path d="M${(330 + rng() * 100).toFixed(0)} ${y - 20} q40 -46 96 -10" stroke="#A8A29E" stroke-width="9" fill="none" stroke-linecap="round"/>
    <rect x="${(620 + rng() * 60).toFixed(0)}" y="${y - 44}" width="46" height="48" rx="6" fill="#DC2626" opacity="0.9"/>
`;

const parkScene = (rng, y) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="#7C9A62"/>
    <path d="M0 ${y + 8} q200 -18 400 0 q200 16 400 0 v120 H0 Z" fill="#84A868" opacity="0.9"/>
    <rect x="${(150 + rng() * 60).toFixed(0)}" y="${y - 40}" width="110" height="14" rx="6" fill="#92400E"/>
    <rect x="${(165 + rng() * 60).toFixed(0)}" y="${y - 26}" width="10" height="40" fill="#78350F"/>
    <rect x="${(235 + rng() * 60).toFixed(0)}" y="${y - 26}" width="10" height="40" fill="#78350F"/>
    <rect x="${(430 + rng() * 60).toFixed(0)}" y="${y - 130}" width="20" height="130" fill="#57534E"/>
    <circle cx="${(440 + rng() * 60).toFixed(0)}" cy="${y - 160}" r="${(58 + rng() * 22).toFixed(0)}" fill="#2F7D4F"/>
    <circle cx="${(410 + rng() * 40).toFixed(0)}" cy="${y - 130}" r="${(40 + rng() * 16).toFixed(0)}" fill="#3C9663"/>
    <circle cx="${(620 + rng() * 80).toFixed(0)}" cy="${y - 90}" r="${(50 + rng() * 24).toFixed(0)}" fill="#35855A"/>
    <path d="M${(300 + rng() * 100).toFixed(0)} ${y + 60} q90 26 190 0" stroke="#D9C8A9" stroke-width="16" fill="none" opacity="0.8"/>
`;

const waterScene = (rng, y) => `
    ${asphalt(y, '#7C8B94')}
    <ellipse cx="${(300 + rng() * 200).toFixed(0)}" cy="${(y + 80).toFixed(0)}" rx="170" ry="46" fill="#38BDF8" opacity="0.85"/>
    <ellipse cx="${(300 + rng() * 200).toFixed(0)}" cy="${(y + 88).toFixed(0)}" rx="120" ry="28" fill="#7DD3FC" opacity="0.9"/>
    <rect x="${(520 + rng() * 80).toFixed(0)}" y="${y - 40}" width="90" height="90" rx="8" fill="#1E88E5"/>
    <circle cx="${(565 + rng() * 80).toFixed(0)}" cy="${y + 8}" r="30" fill="#0D47A1"/>
    <path d="M${(565 + rng() * 80).toFixed(0)} ${y + 8} q-30 24 -60 8" stroke="#38BDF8" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.9"/>
`;

const busStopScene = (rng, y) => `
    ${asphalt(y, '#8B9196')}
    <rect x="${(170 + rng() * 120).toFixed(0)}" y="${y - 170}" width="200" height="80" rx="10" fill="#0D9488" opacity="0.92"/>
    <rect x="${(170 + rng() * 120).toFixed(0)}" y="${y - 96}" width="210" height="10" fill="#134E4A"/>
    <rect x="${(185 + rng() * 120).toFixed(0)}" y="${y - 86}" width="12" height="92" fill="#334155"/>
    <rect x="${(365 + rng() * 20).toFixed(0)}" y="${y - 86}" width="12" height="92" fill="#334155"/>
    <rect x="${(430 + rng() * 140).toFixed(0)}" y="${y - 150}" width="16" height="150" fill="#475569"/>
    <rect x="${(430 + rng() * 140 + 14).toFixed(0)}" y="${y - 146}" width="120" height="120" fill="#0EA5E9" opacity="0.25"/>
    <circle cx="${(640 + rng() * 60).toFixed(0)}" cy="${y - 80}" r="34" fill="#1E3A8A"/>
    <circle cx="${(640 + rng() * 60).toFixed(0)}" cy="${y - 80}" r="20" fill="#F8FAFC"/>
`;

const parkingScene = (rng, y) => `
    ${asphalt(y, '#9CA3AF')}
    <rect x="${(90 + rng() * 60).toFixed(0)}" y="${y - 130}" width="130" height="18" rx="9" fill="#DC2626"/>
    <rect x="${(120 + rng() * 60).toFixed(0)}" y="${y - 70}" width="18" height="80" fill="#DC2626"/>
    <rect x="${(180 + rng() * 40).toFixed(0)}" y="${y - 70}" width="18" height="80" fill="#DC2626"/>
    <path d="M${(400 + rng() * 80).toFixed(0)} ${y - 30} h150 q22 0 30 18 l14 34 q4 14 -10 14 h-190 q-14 0 -14 -14 l0 -36 q0 -16 20 -16z" fill="#1D4ED8"/>
    <circle cx="${(440 + rng() * 60).toFixed(0)}" cy="${y + 22}" r="20" fill="#111827"/>
    <circle cx="${(560 + rng() * 40).toFixed(0)}" cy="${y + 22}" r="20" fill="#111827"/>
    <rect x="${(430 + rng() * 60).toFixed(0)}" y="${y - 18}" width="52" height="18" rx="4" fill="#93C5FD"/>
`;

const burningScene = (rng, y) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="#5C6670"/>
    <rect x="${(520 + rng() * 100).toFixed(0)}" y="${y - 210}" width="150" height="210" fill="#7A2E2E"/>
    <rect x="${(545 + rng() * 100).toFixed(0)}" y="${y - 235}" width="30" height="90" fill="#57534E"/>
    <path d="M${(560 + rng() * 100).toFixed(0)} ${y - 235} q-30 -50 8 -86 q-6 46 44 66 q34 16 8 22z" fill="#94A3B8" opacity="0.85"/>
    <path d="M${(566 + rng() * 100).toFixed(0)} ${y - 245} q-18 -36 10 -60 q-2 30 28 44 q18 12 4 18z" fill="#CBD5E1" opacity="0.7"/>
    <circle cx="${(170 + rng() * 100).toFixed(0)}" cy="${(y - 150).toFixed(0)}" r="40" fill="#FBCFE8" opacity="0.55"/>
`;

const dumpingScene = (rng, y) => `
    ${asphalt(y, '#8A8F83')}
    <ellipse cx="${(300 + rng() * 120).toFixed(0)}" cy="${y + 30}" rx="180" ry="40" fill="#57534E"/>
    <ellipse cx="${(300 + rng() * 120).toFixed(0)}" cy="${y - 20}" rx="130" ry="46" fill="#78716C"/>
    <rect x="${(210 + rng() * 80).toFixed(0)}" y="${y - 90}" width="90" height="52" rx="6" fill="#4D7C0F" transform="rotate(-8 ${(210 + rng() * 80).toFixed(0)} ${y - 90})"/>
    <rect x="${(330 + rng() * 60).toFixed(0)}" y="${y - 76}" width="70" height="44" rx="6" fill="#B91C1C" transform="rotate(6 ${(330 + rng() * 60).toFixed(0)} ${y - 76})"/>
    <circle cx="${(430 + rng() * 60).toFixed(0)}" cy="${y - 40}" r="26" fill="#334155"/>
    <path d="M${(160 + rng() * 60).toFixed(0)} ${y - 30} q60 -30 120 0" stroke="#A8A29E" stroke-width="8" fill="none" stroke-linecap="round"/>
`;

const riverScene = (rng, y) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="#0EA5E9"/>
    <path d="M0 ${y + 10} q100 -14 200 0 q100 12 200 0 q100 -12 200 0 q100 12 200 0 v110 H0 Z" fill="#38BDF8"/>
    <path d="M${(120 + rng() * 100).toFixed(0)} ${y + 60} q60 16 130 0 M${(420 + rng() * 100).toFixed(0)} ${y + 90} q70 18 150 0" stroke="#BAE6FD" stroke-width="7" fill="none" stroke-linecap="round" opacity="0.85"/>
    <ellipse cx="${(250 + rng() * 100).toFixed(0)}" cy="${y + 50}" rx="40" ry="14" fill="#A16207"/>
    <ellipse cx="${(470 + rng() * 80).toFixed(0)}" cy="${y + 66}" rx="30" ry="10" fill="#7C2D12"/>
    <rect x="${(600 + rng() * 80).toFixed(0)}" y="${y - 130}" width="90" height="130" fill="#57534E"/>
`;

const animalScene = (rng, y) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="#9CA380"/>
    <ellipse cx="${(330 + rng() * 140).toFixed(0)}" cy="${y + 60}" rx="150" ry="34" fill="#6B7F55" opacity="0.8"/>
    <ellipse cx="${(330 + rng() * 140).toFixed(0)}" cy="${y - 20}" rx="110" ry="46" fill="#8D6E63"/>
    <circle cx="${(250 + rng() * 100).toFixed(0)}" cy="${y - 62}" r="40" fill="#6D4C41"/>
    <path d="M${(225 + rng() * 90).toFixed(0)} ${y - 92} l-12 -26 l26 10z" fill="#5D4037"/>
    <path d="M${(275 + rng() * 90).toFixed(0)} ${y - 92} l12 -26 l-26 10z" fill="#5D4037"/>
    <circle cx="${(445 + rng() * 80).toFixed(0)}" cy="${y - 40}" r="10" fill="#3E2723"/>
    <path d="M${(455 + rng() * 80).toFixed(0)} ${y - 36} q34 6 30 34" stroke="#3E2723" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="${(560 + rng() * 80).toFixed(0)}" cy="${y - 100}" r="44" fill="#2F7D4F"/>
`;

const graffitiScene = (rng, y) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="#8D857B"/>
    <rect x="60" y="${y - 240}" width="${W - 140}" height="240" fill="#D6D0C6"/>
    <path d="M${(120 + rng() * 60).toFixed(0)} ${y - 160} q60 -50 130 -8 q60 36 16 74 q-60 40 -110 6 q-46 -34 -36 -72z" fill="#7C3AED" opacity="0.8"/>
    <path d="M${(360 + rng() * 80).toFixed(0)} ${y - 190} q80 -20 120 24 q30 44 -28 62 q-70 20 -96 -24 q-20 -40 4 -62z" fill="#F97316" opacity="0.8"/>
    <path d="M${(580 + rng() * 40).toFixed(0)} ${y - 130} q50 -28 96 0 q38 30 0 58 q-50 28 -90 0 q-30 -30 -6 -58z" fill="#EC4899" opacity="0.75"/>
    <path d="M${(150 + rng() * 100).toFixed(0)} ${y - 60} q120 26 260 4" stroke="#DB2777" stroke-width="9" fill="none" opacity="0.6" stroke-linecap="round"/>
`;

const railwayScene = (rng, y) => `
    ${asphalt(y, '#6B7280')}
    <rect x="0" y="${y + 50}" width="${W}" height="16" fill="#52525B"/>
    ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 52}" y="${y + 46}" width="30" height="24" rx="2" fill="#78716C"/>`).join('')}
    <rect x="0" y="${y + 30}" width="${W}" height="7" fill="#3F3F46"/>
    <rect x="0" y="${y + 82}" width="${W}" height="7" fill="#3F3F46"/>
    <path d="M${(470 + rng() * 80).toFixed(0)} ${y - 170} l-70 176 h44 l70 -176z" fill="#FDE047" stroke="#111827" stroke-width="5"/>
    <circle cx="${(470 + rng() * 80 - 24).toFixed(0)}" cy="${y - 96}" r="17" fill="#DC2626"/>
    <circle cx="${(470 + rng() * 80 + 24).toFixed(0)}" cy="${y - 96}" r="17" fill="#111827"/>
`;

const powerScene = (rng, y, night = true) => `
    <rect y="${y}" width="${W}" height="${H - y}" fill="${night ? '#111827' : '#475569'}"/>
    <rect x="${(380 + rng() * 80).toFixed(0)}" y="${y - 220}" width="14" height="220" fill="#1F2937"/>
    <path d="M${(380 + rng() * 80).toFixed(0)} ${y - 200} l-60 40 M${(380 + rng() * 80).toFixed(0)} ${y - 200} l60 40" stroke="#4B5563" stroke-width="6"/>
    <circle cx="${(380 + rng() * 80 - 60).toFixed(0)}" cy="${y - 160}" r="6" fill="#94A3B8" opacity="0.8"/>
    <circle cx="${(380 + rng() * 80 + 60).toFixed(0)}" cy="${y - 160}" r="6" fill="#94A3B8" opacity="0.8"/>
    ${night ? '<path d="M120 ' + (y + 40) + ' q80 -20 180 6" stroke="#334155" stroke-width="8" fill="none"/>' : ''}
    ${night ? `<circle cx="${(160 + rng() * 120).toFixed(0)}" cy="${(y - 120).toFixed(0)}" r="1.8" fill="#E2E8F0"/>` : ''}
`;

const generalScene = (rng, y) => `
    ${asphalt(y, '#94A3B8')}
    <rect x="${(140 + rng() * 80).toFixed(0)}" y="${y - 90}" width="70" height="92" rx="8" fill="#0D9488"/>
    <circle cx="${(175 + rng() * 80).toFixed(0)}" cy="${y - 60}" r="20" fill="#F0FDFA"/>
    <path d="M${(175 + rng() * 80).toFixed(0)} ${y - 72} v24 M${(163 + rng() * 80).toFixed(0)} ${y - 60} h24" stroke="#0F766E" stroke-width="7" stroke-linecap="round"/>
    <path d="M${(400 + rng() * 100).toFixed(0)} ${y + 40} q130 24 260 -4" stroke="#CBD5E1" stroke-width="12" fill="none" opacity="0.7"/>
    <circle cx="${(620 + rng() * 80).toFixed(0)}" cy="${y - 70}" r="40" fill="#2F7D4F"/>
`;

const CATEGORY_SCENE = {
    roads: potholeScene,
    'no-entry': roadworksScene,
    railway: railwayScene,
    parking: parkingScene,
    lighting: (rng, y) => lampScene(rng, y, false),
    'power-outage': (rng, y) => powerScene(rng, y, true),
    cleaning: trashScene,
    'illegal-dumping': dumpingScene,
    'waste-burning': burningScene,
    greenery: parkScene,
    animals: animalScene,
    water: waterScene,
    waterways: riverScene,
    transport: busStopScene,
    'hate-speech': graffitiScene,
    safety: roadworksScene,
    other: generalScene,
};

/**
 * Zwraca tematyczne „zdjęcie” zgłoszenia jako data-URI.
 * @param {string|number} seed — najczęściej id zgłoszenia (stabilna wariacja sceny)
 * @param {string} category — id kategorii backendu (roads, cleaning…)
 */
export const categoryFallbackPhoto = (seed, category) => {
    const scene = CATEGORY_SCENE[String(category).toLowerCase()] || generalScene;
    const skyIndex = Math.abs(Number(seed) || 0) % SKY_PRESETS.length;
    return svgUri(buildScene(Number(seed) || 1, scene, skyIndex));
};

export default categoryFallbackPhoto;
