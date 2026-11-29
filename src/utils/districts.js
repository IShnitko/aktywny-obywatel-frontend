// districts.js — przybliżone przypisanie zgłoszenia do jednej z pięciu głównych
// dzielnic Wrocławia na podstawie współrzędnych (DTO adresu nie niesie dzielnicy).
// Granice są uproszczone (bbox) — wystarczające dla filtrów i infografiki portalu.

export const WROCLAW_DISTRICTS = ['Stare Miasto', 'Śródmieście', 'Krzyki', 'Fabryczna', 'Psie Pole'];

const DISTRICT_BBOX = {
    'Stare Miasto':  { minLat: 51.098, maxLat: 51.126, minLng: 17.010, maxLng: 17.058 },
    'Śródmieście':   { minLat: 51.096, maxLat: 51.140, minLng: 17.058, maxLng: 17.110 },
    'Krzyki':        { minLat: 51.055, maxLat: 51.100, minLng: 16.960, maxLng: 17.100 },
    'Fabryczna':     { minLat: 51.065, maxLat: 51.130, minLng: 16.880, maxLng: 17.012 },
    'Psie Pole':     { minLat: 51.126, maxLat: 51.200, minLng: 16.990, maxLng: 17.230 },
};

/** Zwraca nazwę dzielnicy dla współrzędnych albo null poza granicami. */
export const resolveDistrict = (lat, lng) => {
    if (lat == null || lng == null) return null;
    for (const [name, b] of Object.entries(DISTRICT_BBOX)) {
        if (lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng) return name;
    }
    return null;
};

/** Dzielnica zgłoszenia (z AddressDto lub lat/lng z karty mapy). */
export const complaintDistrict = (complaint) => {
    const lat = complaint?.address?.latitude ?? complaint?.lat;
    const lng = complaint?.address?.longitude ?? complaint?.lng;
    return resolveDistrict(lat, lng);
};

export default complaintDistrict;
