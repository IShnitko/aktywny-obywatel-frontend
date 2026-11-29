// CityLogo.jsx — wektorowy logotyp portalu: tarcza/herb miasta z sylwetką
// Wrocławia (ścieżka katedry na Ostrowie Tumskim + most) i pulsem miasta,
// w miękkim gradencie turkus → granat (#14B8A6 → #1E3A8A).
// Zastępuje dawny trójkąt z wykrzyknikiem (wyglądał jak błąd/warning).
import { Box } from '@mui/material';

export const CityLogoMark = ({ size = 40, withShadow = true }) => (
    <Box
        component="svg"
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        sx={{ flexShrink: 0, display: 'block', filter: withShadow ? 'drop-shadow(0 6px 14px rgba(13, 148, 136, 0.45))' : 'none' }}
    >
        <defs>
            <linearGradient id="aoLogoGrad" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#14B8A6" />
                <stop offset="0.55" stopColor="#0D9488" />
                <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id="aoLogoSky" x1="14" y1="14" x2="50" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="1" stopColor="#CCFBF1" stopOpacity="0.9" />
            </linearGradient>
        </defs>

        {/* Tarcza herbu miasta */}
        <path
            d="M32 3 L56 11 V32 C56 46.5 46 56.5 32 61 C18 56.5 8 46.5 8 32 V11 Z"
            fill="url(#aoLogoGrad)"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinejoin="round"
        />
        {/* Wewnętrzna tarcza — niebo */}
        <path
            d="M32 8.5 L51 14.6 V31.6 C51 43.6 42.8 52.1 32 56.2 C21.2 52.1 13 43.6 13 31.6 V14.6 Z"
            fill="url(#aoLogoSky)"
        />

        {/* Sylwetka katedry (Ostrów Tumski) — dwie wieże z iglicami */}
        <g fill="#1E3A8A">
            <rect x="22" y="26" width="4.6" height="15" rx="0.8" />
            <path d="M24.3 21.5 L27.1 26 H21.5 Z" />
            <circle cx="24.3" cy="20.4" r="1.5" />
            <rect x="31.4" y="24" width="4.6" height="17" rx="0.8" />
            <path d="M33.7 19.5 L36.5 24 H30.9 Z" />
            <circle cx="33.7" cy="18.4" r="1.5" />
            <rect x="27" y="30" width="4" height="11" rx="0.6" opacity="0.85" />
        </g>

        {/* Kamienice po bokach */}
        <g fill="#0D9488">
            <rect x="16.5" y="32" width="4" height="9" rx="0.6" />
            <rect x="41" y="30" width="4.6" height="11" rx="0.6" />
        </g>

        {/* Most — łuki i pylon (Most Grunwaldzki) */}
        <path d="M13 41 H51" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M18 45 q5 -4.5 10 0 M28 45 q5 -4.5 10 0 M38 45 q4.5 -4.5 9 0" stroke="#0D9488" strokeWidth="1.7" fill="none" strokeLinecap="round" />

        {/* Pulse miasta nad tarczą */}
        <path
            d="M20 12.5 h6 l2.4 4 l3.4 -7 l3 10 l2.6 -7 h6.6"
            stroke="#FFFFFF"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.95"
        />
    </Box>
);

/** Pełne logo: znak + nazwa portalu (używane w Headerze, stopce i menu). */
const CityLogo = ({ size = 40, showText = true, light = false }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        <CityLogoMark size={size} />
        {showText && (
            <Box sx={{ minWidth: 0 }}>
                <Box sx={{
                    fontWeight: 800,
                    fontSize: size >= 36 ? '1rem' : '0.85rem',
                    lineHeight: 1.15,
                    color: light ? '#FFFFFF' : 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                }}>
                    Aktywny Obywatel
                </Box>
                {size >= 36 && (
                    <Box sx={{
                        variant: 'caption',
                        fontSize: '0.64rem',
                        letterSpacing: '0.05em',
                        color: light ? 'rgba(255,255,255,0.6)' : 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                    }}>
                        Portal Mieszkańca Wrocławia
                    </Box>
                )}
            </Box>
        )}
    </Box>
);

export default CityLogo;
