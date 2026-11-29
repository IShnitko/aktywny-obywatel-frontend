// Ilustracje SVG "Było / Stało się" — sceny rozwiązanych problemów miasta.
// Wygenerowane jako data URI, w kolorach portalu (turkus / granat), więc
// spójnie wtapiają się w design bez zewnętrznych zasobów.

const svgToDataUri = (svg) =>
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const FRAME = 'width="800" height="500" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg"';

// ---------------------------------------------------------------------------
// Scena 1: Ściana podwórka — wandale czyścą graffiti
// ---------------------------------------------------------------------------
const graffitiBefore = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#DCD7D0"/>
  <line x1="200" y1="0" x2="200" y2="380" stroke="#CFC9C1" stroke-width="4"/>
  <line x1="400" y1="0" x2="400" y2="380" stroke="#CFC9C1" stroke-width="4"/>
  <line x1="600" y1="0" x2="600" y2="380" stroke="#CFC9C1" stroke-width="4"/>
  <rect y="380" width="800" height="120" fill="#C9C2B8"/>
  <path d="M0 380 H800" stroke="#B4ACA0" stroke-width="3"/>
  <path d="M130 120 q40 -40 90 -10 q60 30 20 70 q-40 40 -80 10 q-50 -30 -30 -70z" fill="#8B5CF6" opacity="0.85"/>
  <path d="M300 90 q70 -20 110 20 q30 40 -20 60 q-60 20 -90 -20 q-20 -40 0 -60z" fill="#F97316" opacity="0.8"/>
  <path d="M480 150 q50 -30 100 0 q40 30 0 60 q-50 30 -100 0 q-30 -30 0 -60z" fill="#EC4899" opacity="0.8"/>
  <path d="M180 250 q60 10 80 50 q10 40 -40 40 q-60 0 -70 -40 q-10 -40 30 -50z" fill="#3B82F6" opacity="0.75"/>
  <path d="M520 260 q40 -10 70 20 q30 30 -10 50 q-50 20 -70 -10 q-15 -40 10 -60z" fill="#22C55E" opacity="0.7"/>
  <path d="M100 205 q80 30 180 10" stroke="#7C3AED" stroke-width="8" fill="none" opacity="0.55" stroke-linecap="round"/>
  <path d="M420 235 q90 20 170 -10" stroke="#DB2777" stroke-width="8" fill="none" opacity="0.5" stroke-linecap="round"/>
  <path d="M660 40 l30 60 l-20 40 l35 50" stroke="#A8A29E" stroke-width="4" fill="none"/>
  <path d="M60 300 l25 45 l-15 35" stroke="#A8A29E" stroke-width="3" fill="none"/>
  <ellipse cx="120" cy="425" rx="70" ry="16" fill="#8D8A83" opacity="0.5"/>
  <ellipse cx="640" cy="430" rx="55" ry="30" fill="#3F3F46"/>
  <ellipse cx="700" cy="447" rx="45" ry="25" fill="#27272A"/>
  <ellipse cx="588" cy="450" rx="40" ry="22" fill="#52525B"/>
</svg>`;

const graffitiAfter = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#FDF6EC"/>
  <line x1="200" y1="0" x2="200" y2="380" stroke="#F3EADA" stroke-width="4"/>
  <line x1="400" y1="0" x2="400" y2="380" stroke="#F3EADA" stroke-width="4"/>
  <line x1="600" y1="0" x2="600" y2="380" stroke="#F3EADA" stroke-width="4"/>
  <rect y="380" width="800" height="120" fill="#E7DCCB"/>
  <path d="M0 380 H800" stroke="#D6C7B2" stroke-width="3"/>
  <circle cx="720" cy="80" r="42" fill="#FDE68A"/>
  <rect x="330" y="90" width="150" height="180" rx="14" fill="#FFFFFF" stroke="#E2D8C8" stroke-width="3"/>
  <circle cx="405" cy="155" r="34" fill="#14B8A6"/>
  <path d="M388 150 l14 14 l22 -26" stroke="#FFFFFF" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M365 215 h80" stroke="#1E3A8A" stroke-width="9" stroke-linecap="round"/>
  <path d="M380 240 h50" stroke="#14B8A6" stroke-width="7" stroke-linecap="round"/>
  <rect x="90" y="322" width="92" height="58" rx="10" fill="#1E3A8A"/>
  <circle cx="136" cy="285" r="46" fill="#34D399"/>
  <circle cx="108" cy="308" r="30" fill="#10B981"/>
  <circle cx="163" cy="310" r="26" fill="#6EE7B7"/>
  <rect x="565" y="328" width="150" height="14" rx="7" fill="#0D9488"/>
  <rect x="580" y="342" width="12" height="38" fill="#115E59"/>
  <rect x="688" y="342" width="12" height="38" fill="#115E59"/>
  <circle cx="305" cy="366" r="9" fill="#F59E0B"/>
  <circle cx="326" cy="373" r="7" fill="#EC4899"/>
  <circle cx="288" cy="376" r="6" fill="#38BDF8"/>
</svg>`;

// ---------------------------------------------------------------------------
// Scena 2: Fasada kamienicy — renowacja elewacji
// ---------------------------------------------------------------------------
const facadeBefore = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#CFC5B8"/>
  <rect x="0" y="0" width="800" height="60" fill="#BFB4A6"/>
  <ellipse cx="150" cy="120" rx="70" ry="40" fill="#94A3B8" opacity="0.4"/>
  <ellipse cx="620" cy="90" rx="90" ry="46" fill="#94A3B8" opacity="0.35"/>
  <ellipse cx="680" cy="300" rx="60" ry="70" fill="#8C8272" opacity="0.3"/>
  <path d="M240 70 l30 55 l-18 40 l30 60 l-14 45" stroke="#78716C" stroke-width="4" fill="none"/>
  <path d="M90 260 l35 30 l-10 40" stroke="#78716C" stroke-width="3" fill="none"/>
  <path d="M300 160 q50 30 20 70 q-40 30 -60 -10 q-15 -40 40 -60z" fill="#8B5CF6" opacity="0.7"/>
  <path d="M430 280 q60 -10 90 25 q20 35 -30 40 q-60 5 -70 -25 q-8 -30 10 -40z" fill="#F97316" opacity="0.6"/>
  <rect x="330" y="90" width="110" height="130" rx="6" fill="#334155"/>
  <path d="M335 95 L430 215 M435 100 L340 210" stroke="#94A3B8" stroke-width="6"/>
  <rect x="100" y="90" width="110" height="130" rx="6" fill="#475569"/>
  <rect x="560" y="90" width="110" height="130" rx="6" fill="#475569"/>
  <rect x="100" y="270" width="110" height="110" rx="6" fill="#475569"/>
  <rect x="560" y="270" width="110" height="110" rx="6" fill="#334155"/>
  <path d="M565 275 L660 375 M665 280 L570 370" stroke="#94A3B8" stroke-width="5"/>
  <rect x="330" y="270" width="110" height="110" rx="6" fill="#3F4A5A"/>
  <rect x="0" y="400" width="800" height="100" fill="#A8A094"/>
  <path d="M0 400 H800" stroke="#8F877B" stroke-width="4"/>
</svg>`;

const facadeAfter = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#F4FAFC"/>
  <rect x="0" y="0" width="800" height="60" fill="#CCFBF1"/>
  <rect x="100" y="90" width="110" height="130" rx="8" fill="#E0F2FE" stroke="#14B8A6" stroke-width="7"/>
  <rect x="330" y="90" width="110" height="130" rx="8" fill="#E0F2FE" stroke="#14B8A6" stroke-width="7"/>
  <rect x="560" y="90" width="110" height="130" rx="8" fill="#E0F2FE" stroke="#14B8A6" stroke-width="7"/>
  <rect x="100" y="270" width="110" height="110" rx="8" fill="#E0F2FE" stroke="#14B8A6" stroke-width="7"/>
  <rect x="560" y="270" width="110" height="110" rx="8" fill="#E0F2FE" stroke="#14B8A6" stroke-width="7"/>
  <rect x="330" y="270" width="120" height="230" rx="10" fill="#1E3A8A"/>
  <circle cx="390" cy="385" r="7" fill="#F8FAFC"/>
  <path d="M100 240 h120 M330 240 h110 M560 240 h110" stroke="#2DD4BF" stroke-width="6" stroke-linecap="round"/>
  <rect x="105" y="238" width="110" height="22" rx="8" fill="#F97316"/>
  <circle cx="125" cy="230" r="8" fill="#EC4899"/>
  <circle cx="150" cy="228" r="8" fill="#F59E0B"/>
  <circle cx="172" cy="232" r="8" fill="#EC4899"/>
  <rect x="565" y="238" width="110" height="22" rx="8" fill="#F97316"/>
  <circle cx="585" cy="230" r="8" fill="#EC4899"/>
  <circle cx="610" cy="228" r="8" fill="#F59E0B"/>
  <circle cx="632" cy="232" r="8" fill="#EC4899"/>
  <rect x="20" y="60" width="70" height="46" rx="8" fill="#0F172A"/>
  <path d="M34 88 l14 -14 l12 10 l18 -20" stroke="#2DD4BF" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="700" y="140" width="66" height="60" rx="10" fill="#CCFBF1" stroke="#14B8A6" stroke-width="4"/>
  <path d="M715 168 q18 -16 36 0" stroke="#0D9488" stroke-width="5" fill="none" stroke-linecap="round"/>
  <circle cx="722" cy="180" r="6" fill="#0D9488"/>
  <circle cx="744" cy="180" r="6" fill="#0D9488"/>
  <rect x="0" y="430" width="800" height="70" fill="#D8E4DC"/>
  <path d="M0 430 H800" stroke="#B7C6BC" stroke-width="4"/>
</svg>`;

// ---------------------------------------------------------------------------
// Scena 3: Chodnik przy parku — nowa nawierzchnia i zieleń
// ---------------------------------------------------------------------------
const pathBefore = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#EDF0F2"/>
  <ellipse cx="640" cy="70" rx="60" ry="24" fill="#CBD5E1"/>
  <ellipse cx="180" cy="60" rx="80" ry="22" fill="#CBD5E1"/>
  <rect y="330" width="800" height="170" fill="#9CAA7E"/>
  <path d="M40 350 q30 20 0 40 M120 420 q25 15 0 35 M680 360 q30 18 0 40 M740 430 q22 14 0 32" stroke="#7C8B60" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M0 330 H800" stroke="#7C8B60" stroke-width="4"/>
  <rect x="60" y="345" width="130" height="46" rx="4" fill="#B9B3A5" transform="rotate(-3 60 345)"/>
  <rect x="210" y="348" width="130" height="44" rx="4" fill="#A8A296" transform="rotate(2 210 348)"/>
  <rect x="360" y="352" width="120" height="40" rx="4" fill="#C1BBAE" transform="rotate(-4 360 352)"/>
  <rect x="500" y="350" width="130" height="44" rx="4" fill="#9C9788" transform="rotate(3 500 350)"/>
  <rect x="650" y="347" width="120" height="46" rx="4" fill="#B0AA9C" transform="rotate(-2 650 347)"/>
  <ellipse cx="300" cy="435" rx="85" ry="22" fill="#7FA6CC" opacity="0.8"/>
  <ellipse cx="330" cy="430" rx="45" ry="12" fill="#A5C6E4" opacity="0.9"/>
  <path d="M470 415 l40 25 l-25 30" stroke="#847E70" stroke-width="4" fill="none"/>
  <path d="M545 395 l30 40" stroke="#847E70" stroke-width="3" fill="none"/>
  <g transform="rotate(8 120 330)">
    <rect x="115" y="260" width="10" height="70" fill="#8C7B62"/>
    <rect x="90" y="268" width="46" height="8" rx="3" fill="#A38E70"/>
  </g>
  <path d="M705 200 q-40 60 10 120 M705 200 q35 50 -5 115" stroke="#6E7B54" stroke-width="5" fill="none" stroke-linecap="round"/>
  <circle cx="690" cy="330" r="8" fill="#D4A017"/>
</svg>`;

const pathAfter = `
<svg ${FRAME}>
  <rect width="800" height="500" fill="#E0F2FE"/>
  <circle cx="660" cy="80" r="46" fill="#FDE68A"/>
  <ellipse cx="160" cy="70" rx="85" ry="26" fill="#FFFFFF" opacity="0.9"/>
  <ellipse cx="430" cy="55" rx="60" ry="20" fill="#FFFFFF" opacity="0.8"/>
  <rect y="330" width="800" height="170" fill="#86EFAC"/>
  <circle cx="70" cy="380" r="9" fill="#F59E0B"/>
  <circle cx="120" cy="430" r="8" fill="#EC4899"/>
  <circle cx="740" cy="390" r="9" fill="#EC4899"/>
  <circle cx="700" cy="445" r="8" fill="#F59E0B"/>
  <rect x="0" y="345" width="800" height="110" fill="#E2E8F0"/>
  <path d="M0 345 H800" stroke="#CBD5E1" stroke-width="4"/>
  <path d="M0 400 H800 M0 455 H800" stroke="#CBD5E1" stroke-width="3"/>
  <path d="M100 345 V455 M250 345 V455 M400 345 V455 M550 345 V455 M700 345 V455" stroke="#CBD5E1" stroke-width="3"/>
  <rect x="330" y="180" width="14" height="165" rx="6" fill="#0F172A"/>
  <circle cx="337" cy="172" r="18" fill="#FDE68A" stroke="#0F172A" stroke-width="4"/>
  <rect x="600" y="240" width="12" height="105" rx="5" fill="#0F172A"/>
  <circle cx="606" cy="233" r="14" fill="#FDE68A" stroke="#0F172A" stroke-width="4"/>
  <rect x="90" y="270" width="100" height="60" rx="10" fill="#0D9488"/>
  <circle cx="140" cy="240" r="44" fill="#34D399"/>
  <circle cx="118" cy="262" r="28" fill="#10B981"/>
  <circle cx="166" cy="262" r="24" fill="#6EE7B7"/>
</svg>`;

export const SCENES = [
    {
        id: 'graffiti',
        title: 'Ściana podwórka po zgłoszeniu wandalizmu',
        location: 'os. Gajowice, Wrocław',
        before: svgToDataUri(graffitiBefore),
        after: svgToDataUri(graffitiAfter),
    },
    {
        id: 'fasada',
        title: 'Renowacja fasady kamienicy',
        location: 'ul. Ładna 12, Wrocław',
        before: svgToDataUri(facadeBefore),
        after: svgToDataUri(facadeAfter),
    },
    {
        id: 'chodnik',
        title: 'Nowa nawierzchnia chodnika przy parku',
        location: 'Park Południowy, Wrocław',
        before: svgToDataUri(pathBefore),
        after: svgToDataUri(pathAfter),
    },
];
