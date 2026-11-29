// categoryIcons.js — tematyczne ikony Lucide dla kategorii, statusów i sekcji.
// Jedno źródło prawdy: każda kategoria ma wektorową ikonę, kolor marki i emoji fallback.
import {
    Route,
    Trash2,
    Sparkles,
    Trees,
    Droplets,
    Lightbulb,
    ShieldAlert,
    Dog,
    Bus,
    Flame,
    SquareParking,
    Ban,
    Biohazard,
    Waves,
    MessageCircleHeart,
    TrainFrontTunnel,
    Zap,
    ClipboardList,
    ArrowRight,
    Search,
    MapPin,
    HeartHandshake,
    Trophy,
    BarChart3,
    Users,
    Building2,
    Vote,
    Camera,
    Wrench,
    Hammer,
    Paintbrush,
    Footprints,
    TrafficCone,
    Recycle,
    Siren,
} from 'lucide-react';

/** Mapa kategorii backendu (CategoryDto.id) na ikonę tematyczną i kolor podkładki. */
export const CATEGORY_ICON_MAP = {
    roads:             { Icon: Route,             color: '#E53935' },
    transport:         { Icon: Bus,               color: '#00ACC1' },
    cleaning:          { Icon: Trash2,            color: '#8E24AA' },
    greenery:          { Icon: Trees,             color: '#43A047' },
    water:             { Icon: Droplets,          color: '#1E88E5' },
    'waste-burning':   { Icon: Flame,             color: '#F4511E' },
    parking:           { Icon: SquareParking,     color: '#FB8C00' },
    'no-entry':        { Icon: Ban,               color: '#E53935' },
    'illegal-dumping': { Icon: Biohazard,      color: '#8E24AA' },
    waterways:         { Icon: Waves,             color: '#00ACC1' },
    animals:           { Icon: Dog,               color: '#43A047' },
    'hate-speech':     { Icon: MessageCircleHeart, color: '#757575' },
    railway:           { Icon: TrainFrontTunnel,  color: '#FB8C00' },
    'power-outage':    { Icon: Zap,               color: '#FBC02D' },
    lighting:          { Icon: Lightbulb,         color: '#FBC02D' },
    safety:            { Icon: ShieldAlert,       color: '#E53935' },
    other:             { Icon: ClipboardList,     color: '#9E9E9E' },
};

/** Ikony statusów zgłoszeń — spójne z STATUS_COLORS z mapConfig. */
export const STATUS_ICON_MAP = {
    NEW:         { Icon: Siren,        color: '#1565C0' },
    ROUTED:      { Icon: Footprints,   color: '#F57F17' },
    IN_PROGRESS: { Icon: Hammer,       color: '#00897B' },
    RESOLVED:    { Icon: Sparkles,     color: '#2E7D32' },
    ARCHIVED:    { Icon: Paintbrush,   color: '#757575' },
};

/** Różne drobne ikony tematyczne używane w sekcjach portalu. */
export const THEME_ICONS = {
    search: Search,
    pin: MapPin,
    neighbors: HeartHandshake,
    trophy: Trophy,
    chart: BarChart3,
    users: Users,
    office: Building2,
    vote: Vote,
    camera: Camera,
    tools: Wrench,
    cone: TrafficCone,
    recycle: Recycle,
    arrow: ArrowRight,
};

// Bezpieczne fallbacki — nieznane kategorie nie powinny wywalać renderu.
const FALLBACK = CATEGORY_ICON_MAP.other;

/**
 * Zwraca konfigurację ikony dla kategorii:
 * getCategoryIcon('roads') → { Icon: Route, color: '#E53935' }
 */
export function getCategoryIcon(categoryId) {
    if (!categoryId) return FALLBACK;
    const key = String(categoryId).toLowerCase();
    return CATEGORY_ICON_MAP[key] || FALLBACK;
}

export function getStatusIcon(status) {
    if (!status) return STATUS_ICON_MAP.NEW;
    return STATUS_ICON_MAP[status] || STATUS_ICON_MAP.NEW;
}
