import L from 'leaflet';

// Fix dla domyślnych ikon Leaflet w Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Stylowy pinezka w kolorach design-systemu portalu:
// biała obwódka, kolor statusu w środku, miękki cień i punkt addressowy.
export const createColoredIcon = (color) =>
    L.divIcon({
        className: '',
        html: `
      <div style="
        filter: drop-shadow(0 3px 4px rgba(15, 23, 42, 0.35));
        transition: transform 0.15s ease;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 40" width="28" height="40">
          <path
            d="M14 0C6.82 0 1 5.82 1 13c0 9.75 13 27 13 27s13-17.25 13-27C27 5.82 21.18 0 14 0z"
            fill="${color}"
            stroke="#FFFFFF"
            stroke-width="2.5"
          />
          <circle cx="14" cy="13" r="5.5" fill="#FFFFFF" opacity="0.95"/>
          <circle cx="14" cy="13" r="2.4" fill="${color}"/>
        </svg>
      </div>
    `,
        iconSize: [28, 40],
        iconAnchor: [14, 40],
        popupAnchor: [0, -40],
    });
