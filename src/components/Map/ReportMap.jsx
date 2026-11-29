import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import debounce from 'lodash.debounce';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
    WROCLAW_CENTER, DEFAULT_ZOOM, STATUS_COLORS,
    MAP_CONTAINER_MAX_ZOOM, MAP_MAX_ZOOM,
} from '../../config/mapConfig';
import { BACKEND_CATEGORY_TO_LABEL } from '../../config/reportCategories';
import { createColoredIcon } from '../../utils/leafletIcons';
import PortalTileLayer from './PortalTileLayer';
import spreadMarkers from '../../utils/markerSpread';

const MapResizer = () => {
    const map = useMap();
    useEffect(() => {
        setTimeout(() => map.invalidateSize(), 100);
    }, [map]);
    return null;
};

// Przekazanie instancji mapy rodzicowi (zoom, geolokalizacja, reset widoku)
const MapReadyBridge = ({ onMapReady }) => {
    const map = useMap();
    useEffect(() => {
        onMapReady?.(map);
        return () => onMapReady?.(null);
    }, [map, onMapReady]);
    return null;
};

const BoundingBoxListener = ({ onBoundsChange }) => {
    const callbackRef = useRef(onBoundsChange);
    useEffect(() => {
        callbackRef.current = onBoundsChange;
    }, [onBoundsChange]);

    const map = useMapEvents({
        moveend: () => {
            const bounds = map.getBounds();
            callbackRef.current({
                minLat: bounds.getSouthWest().lat,
                maxLat: bounds.getNorthEast().lat,
                minLng: bounds.getSouthWest().lng,
                maxLng: bounds.getNorthEast().lng,
            });
        },
    });

    // Fire once on mount only
    useEffect(() => {
        const bounds = map.getBounds();
        callbackRef.current({
            minLat: bounds.getSouthWest().lat,
            maxLat: bounds.getNorthEast().lat,
            minLng: bounds.getSouthWest().lng,
            maxLng: bounds.getNorthEast().lng,
        });
    }, [map]);

    return null;
};

// Klastery w palecie portalu: turkus → granat według liczby zgłoszeń
const createClusterIcon = (cluster) => {
    const count = cluster.getChildCount();
    let size, fontSize, bg;

    if (count < 10) {
        size = 44; fontSize = 15;
        bg = 'linear-gradient(135deg, #2DD4BF 0%, #14B8A6 100%)';
    } else if (count < 50) {
        size = 54; fontSize = 17;
        bg = 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)';
    } else {
        size = 64; fontSize = 19;
        bg = 'linear-gradient(135deg, #134E4A 0%, #0F172A 100%)';
    }

    return L.divIcon({
        html: `<div style="
            width: ${size}px;
            height: ${size}px;
            border-radius: 50%;
            background: ${bg};
            border: 3px solid rgba(255,255,255,0.9);
            box-shadow: 0 4px 14px rgba(15, 23, 42, 0.35);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: ${fontSize}px;
            font-weight: 800;
            font-family: 'Inter', 'Segoe UI', sans-serif;
        ">${count}</div>`,
        className: '',
        iconSize: L.point(size, size),
        iconAnchor: L.point(size / 2, size / 2),
    });
};

const ReportMap = ({
    reports = [],
    height = '100%',
    onMarkerClick,
    onBoundsChange,
    onMapReady,
}) => {
    const debouncedBoundsChange = useMemo(
        () => debounce((bounds) => onBoundsChange?.(bounds), 400),
        [onBoundsChange]
    );

    // Rozdzielenie nakładających się znaczników (spiralny offset) —
    // każda pinezka w tym samym punkcie jest klikalna osobno.
    const spread = useMemo(() => spreadMarkers(reports), [reports]);

    return (
        <MapContainer
            center={WROCLAW_CENTER}
            zoom={DEFAULT_ZOOM}
            style={{ height, width: '100%', background: '#DDE6EA' }}
            zoomControl={false}
            maxZoom={MAP_MAX_ZOOM}
        >
            <MapResizer />
            <MapReadyBridge onMapReady={onMapReady} />
            <BoundingBoxListener onBoundsChange={debouncedBoundsChange} />
            {/* Podkładka portalu: Carto Voyager → fallback OSM → Esri (sonda w mapConfig).
                Limity zoomu eliminują kafelki „Map data not yet available”. */}
            <PortalTileLayer />
            {/* spiderfyOnMaxZoom — kliknięcie klastra rozkłada pinezki w wachlarz;
                disableClusteringAtZoom 17 + spreadMarkers dla identycznych punktów */}
            <MarkerClusterGroup
                chunkedLoading
                maxClusterRadius={60}
                disableClusteringAtZoom={17}
                showCoverageOnHover={false}
                spiderfyOnMaxZoom
                spiderfyDistanceMultiplier={1.6}
                iconCreateFunction={createClusterIcon}
            >
                {spread.map(({ report, pos }) => (
                    <Marker
                        key={report.id}
                        position={pos}
                        icon={createColoredIcon(STATUS_COLORS[report.status] ?? '#757575')}
                        // Dostępna nazwa markera dla czytników ekranu (WCAG 4.1.2)
                        title={report.title}
                        eventHandlers={{
                            click: () => onMarkerClick?.(report),
                        }}
                    >
                        <Tooltip direction="top" offset={[0, -12]} opacity={1} className="custom-tooltip">
                            <div className="tooltip-inner">
                                <span style={{ color: '#0D9488', fontWeight: 700, fontSize: 13 }}>{BACKEND_CATEGORY_TO_LABEL[report.category] ?? report.category}</span>
                                <span style={{ color: '#94A3B8', margin: '0 6px' }}>•</span>
                                <span style={{ color: '#334155', fontSize: 12 }}>{report.title}</span>
                            </div>
                        </Tooltip>
                    </Marker>
                ))}
            </MarkerClusterGroup>
        </MapContainer>
    );
};

export default ReportMap;
