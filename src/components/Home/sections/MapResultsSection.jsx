import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, IconButton, Stack, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import { MapContainer, Marker, Tooltip, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import SectionHeading from '../SectionHeading';
import { complaintService } from '../../../services/complaintService';
import { statsService } from '../../../services/statsService';
import { STATUS_COLORS, MAP_CONTAINER_MAX_ZOOM } from '../../../config/mapConfig';
import PortalTileLayer from '../../Map/PortalTileLayer';
import { createColoredIcon } from '../../../utils/leafletIcons';
import { BACKEND_CATEGORY_TO_LABEL } from '../../../config/reportCategories';

// Sekcja 8: PRAWDZIWA interaktywna mapa wyników — klastry zgłoszeń z bazy danych
// (realne współrzędne z /api/complaints/map) + legenda dzielnic z /api/stats/districts.

const BBOX = { minLat: 50.95, maxLat: 51.25, minLng: 16.8, maxLng: 17.3 };

// Centroidy dzielnic do przelotu z legendy
const DISTRICT_CENTROIDS = {
    'Stare Miasto': [51.115, 17.02],
    'Śródmieście': [51.11, 17.08],
    'Krzyki': [51.07, 17.04],
    'Fabryczna': [51.115, 16.96],
    'Psie Pole': [51.15, 17.15],
};

const MapControls = ({ onZoomRef, onFlyRef }) => {
    const map = useMap();
    useEffect(() => {
        onZoomRef.current = {
            in: () => map.zoomIn(),
            out: () => map.zoomOut(),
            flyTo: (latlng, zoom = 13) => map.flyTo(latlng, zoom, { duration: 1.1 }),
            reset: () => map.flyTo([51.1079, 17.0385], 12, { duration: 0.9 }),
        };
    }, [map, onZoomRef]);
    useEffect(() => {
        setTimeout(() => map.invalidateSize(), 150);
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
            width: ${size}px; height: ${size}px; border-radius: 50%;
            background: ${bg};
            border: 3px solid rgba(255,255,255,0.9);
            box-shadow: 0 4px 14px rgba(15, 23, 42, 0.35);
            display: flex; align-items: center; justify-content: center;
            color: white; font-size: ${fontSize}px; font-weight: 800;
            font-family: 'Inter', 'Segoe UI', sans-serif;
        ">${count}</div>`,
        className: '',
        iconSize: L.point(size, size),
        iconAnchor: L.point(size / 2, size / 2),
    });
};

const MapResultsSection = () => {
    const navigate = useNavigate();
    const [reports, setReports] = useState([]);
    const [districts, setDistricts] = useState([]);
    const controlsRef = useRef({});
    const controls = controlsRef.current;

    // Realne zgłoszenia z bazy + agregacje dzielnicowe z otwartych statystyk
    useEffect(() => {
        complaintService.getMapReports(BBOX)
            .then((data) => setReports(Array.isArray(data) ? data : []))
            .catch(() => setReports([]));
        statsService.getDistricts()
            .then((data) => setDistricts(Array.isArray(data) ? data.filter(d => d.district !== 'Poza Wrocławiem') : []))
            .catch(() => setDistricts([]));
    }, []);

    const handleMarkerClick = useCallback((report) => {
        navigate(`/zgloszenie/${report.id}`);
    }, [navigate]);

    return (
        <Box
            component="section"
            id="mapa-wynikow"
            sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 }, py: { xs: 10, md: 14 } }}
        >
            <SectionHeading
                eyebrow="MAPA WYNIKÓW"
                title="Wyniki pracy na mapie"
                description="Każdy klaster to zgłoszenia mieszkańców z bazy danych. Kliknij pinezkę lub dzielnicę, aby sprawdzić, co zmienia się w Twojej okolicy."
            />

            <Box sx={{
                bgcolor: 'var(--surface-white)',
                borderRadius: 'var(--radius-xl)',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid rgba(15, 23, 42, 0.06)',
                overflow: 'hidden',
            }}>
                <Box sx={{ position: 'relative', height: 420 }}>
                    <MapContainer
                        center={[51.1079, 17.0385]}
                        zoom={12}
                        style={{ height: '100%', width: '100%', background: '#EAF6F2' }}
                        zoomControl={false}
                        scrollWheelZoom={false}
                    
        maxZoom={MAP_CONTAINER_MAX_ZOOM}>
                        <MapControls onZoomRef={controlsRef} />
                        {/* Kolorowe, przyjazne kafelki OpenStreetMap (zielone parki, błękitne rzeki) */}
                        <PortalTileLayer />
                        <MarkerClusterGroup
                            chunkedLoading
                            maxClusterRadius={55}
                            disableClusteringAtZoom={16}
                            iconCreateFunction={createClusterIcon}
                        >
                            {reports.map((report) => (
                                <Marker
                                    key={report.id}
                                    position={[report.address?.latitude ?? report.lat, report.address?.longitude ?? report.lng]}
                                    icon={createColoredIcon(STATUS_COLORS[report.status] ?? '#14B8A6')}
                                    eventHandlers={{ click: () => handleMarkerClick(report) }}
                                >
                                    <Tooltip direction="top" offset={[0, -12]} opacity={1} className="custom-tooltip">
                                        <div className="tooltip-inner">
                                            <span style={{ color: '#0D9488', fontWeight: 700, fontSize: 13 }}>
                                                {BACKEND_CATEGORY_TO_LABEL[report.category] ?? report.category}
                                            </span>
                                            <span style={{ color: '#94A3B8', margin: '0 6px' }}>•</span>
                                            <span style={{ color: '#334155', fontSize: 12 }}>{report.title}</span>
                                        </div>
                                    </Tooltip>
                                </Marker>
                            ))}
                        </MarkerClusterGroup>
                    </MapContainer>

                    {/* przyciski zoom / pełna mapa */}
                    <Stack
                        spacing={1}
                        sx={{
                            position: 'absolute',
                            top: 14, right: 14,
                            bgcolor: '#FFFFFF',
                            borderRadius: '12px',
                            p: 0.75,
                            boxShadow: 'var(--shadow-card-hover)',
                            zIndex: 1000,
                        }}
                    >
                        <IconButton size="small" onClick={() => controls?.in?.()} aria-label="Przybliż mapę" sx={{ color: 'var(--text-navy)' }}>
                            <AddIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => controls?.out?.()} aria-label="Oddal mapę" sx={{ color: 'var(--text-navy)' }}>
                            <RemoveIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => navigate('/mapa')} aria-label="Otwórz mapę zgłoszeń" sx={{ color: 'var(--accent-turquoise-hover)' }}>
                            <MyLocationIcon fontSize="small" />
                        </IconButton>
                    </Stack>

                    {/* legenda dzielnic — realne agregacje z /api/stats/districts */}
                    <Stack
                        direction="row"
                        spacing={0.75}
                        useFlexGap
                        flexWrap="wrap"
                        sx={{
                            position: 'absolute',
                            bottom: 14, left: 14,
                            maxWidth: 'calc(100% - 90px)',
                            zIndex: 1000,
                        }}
                    >
                        {districts.map((d) => (
                            <Chip
                                key={d.district}
                                size="small"
                                onClick={() => controls?.flyTo?.(DISTRICT_CENTROIDS[d.district], 14)}
                                label={`${d.district}: ${d.resolved ?? 0} ✓`}
                                sx={{
                                    bgcolor: 'rgba(255, 255, 255, 0.94)',
                                    backdropFilter: 'blur(6px)',
                                    fontWeight: 800,
                                    fontSize: '0.72rem',
                                    boxShadow: 'var(--shadow-card)',
                                    border: '1px solid rgba(20, 184, 166, 0.35)',
                                    '&:hover': { bgcolor: '#fff', borderColor: 'var(--accent-turquoise)' },
                                }}
                            />
                        ))}
                    </Stack>
                </Box>

                {/* Szerokie CTA */}
                <Button
                    fullWidth
                    onClick={() => navigate('/mapa')}
                    sx={{
                        bgcolor: 'var(--navy-deep)',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        fontSize: '0.95rem',
                        py: 2.5,
                        borderRadius: 0,
                        '&:hover': { bgcolor: '#1E293B' },
                    }}
                >
                    Raporty z pracy platformy
                </Button>
            </Box>
        </Box>
    );
};

export default MapResultsSection;
