// markerSpread.js — rozdzielanie nakładających się znaczników zgłoszeń.
// Gdy kilka zgłoszeń ma identyczne lub niemal identyczne współrzędne (ten sam
// adres, ten sam punkt na mapie), markerzy nachodzą na siebie i nie da się
// ich kliknąć osobno. Funkcja rozkłada duplikaty w spiralfę (złoty kąt)
// wokół oryginalnego punktu — małe przesunięcia (~2–9 m) nie psują klastrów
// (klasteryzator i tak grupuje je w jeden licznik), ale przy dużym zoomie
// (disableClusteringAtZoom) każda pinezka jest widoczna i klikalna osobno.

const GOLDEN_ANGLE = 2.399963229728653; // radiany — układ słonecznika
const BASE_RADIUS_DEG = 0.00003;        // ~3,3 m na szerokości Wrocławia

/**
 * @param {Array} reports — zgłoszenia z address.latitude/longitude lub lat/lng
 * @returns {Array<{ report: object, pos: [number, number], offset: boolean }>}
 */
export const spreadMarkers = (reports = []) => {
    // grupowanie po zaokrąglonych współrzędnych (~1 m rozdzielczości)
    const groups = new Map();
    reports.forEach((report) => {
        const lat = report?.address?.latitude ?? report?.lat;
        const lng = report?.address?.longitude ?? report?.lng;
        if (lat == null || lng == null) return;
        const key = `${Number(lat).toFixed(5)}|${Number(lng).toFixed(5)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ report, lat: Number(lat), lng: Number(lng) });
    });

    const out = [];
    groups.forEach((members) => {
        if (members.length === 1) {
            out.push({ report: members[0].report, pos: [members[0].lat, members[0].lng], offset: false });
            return;
        }
        // spiralfę: i-ty element → kąt i·φ, promień rośnie jak √i
        members.forEach(({ report, lat, lng }, i) => {
            if (i === 0) {
                out.push({ report, pos: [lat, lng], offset: false });
                return;
            }
            const angle = i * GOLDEN_ANGLE;
            const radius = BASE_RADIUS_DEG * Math.sqrt(i + 1);
            const dLat = radius * Math.cos(angle);
            const dLng = (radius * Math.sin(angle)) / Math.max(0.6, Math.cos((lat * Math.PI) / 180));
            out.push({
                report,
                pos: [lat + dLat, lng + dLng],
                offset: true,
            });
        });
    });
    return out;
};

export default spreadMarkers;
