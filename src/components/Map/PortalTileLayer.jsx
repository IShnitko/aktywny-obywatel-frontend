// PortalTileLayer.jsx — wspólna podkładka wszystkich map portalu.
// Rozwiązuje URL kafelków asynchronicznie (sonda Carto Voyager → fallback OSM →
// Esri, patrz mapConfig.resolveMapTileUrl) i ustawia bezpieczne limity zoomu
// (maxNativeZoom 18 + maxZoom 20), dzięki czemu przy maksymalnym przybliżeniu
// Leaflet skaluje kafelki zamiast pokazywać „Map data not yet available”.
import { useEffect, useState } from 'react';
import { TileLayer } from 'react-leaflet';
import {
    resolveMapTileUrl,
    MAP_MAX_NATIVE_ZOOM,
    MAP_MAX_ZOOM,
} from '../../config/mapConfig';

// Atrybucja adekwatna do aktywnej podkładki
const attributionFor = (url) => {
    if (url.includes('cartocdn')) return '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
    if (url.includes('openstreetmap.org')) return '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    return 'Tiles &copy; Esri — Sources: Esri, GEBCO, NOAA, USGS &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/attributions">CARTO</a>';
};

const PortalTileLayer = ({ ...props }) => {
    const [url, setUrl] = useState(null);
    const [attribution, setAttribution] = useState(null);

    useEffect(() => {
        let mounted = true;
        resolveMapTileUrl().then((resolved) => {
            if (mounted) { setUrl(resolved); setAttribution(attributionFor(resolved)); }
        });
        return () => { mounted = false; };
    }, []);

    if (!url) return null;

    return (
        <TileLayer
            attribution={attribution}
            url={url}
            maxNativeZoom={MAP_MAX_NATIVE_ZOOM}
            maxZoom={MAP_MAX_ZOOM}
            {...props}
        />
    );
};

export default PortalTileLayer;
