import { useEffect, useState, useRef, useCallback } from 'react';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import {
    Box, Stack, Typography, Button, TextField, IconButton, Alert, CircularProgress,
    InputAdornment, List, ListItemButton, ListItemText, Paper,
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import debounce from 'lodash.debounce';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { WROCLAW_CENTER, DEFAULT_ZOOM , MAP_CONTAINER_MAX_ZOOM } from '../../config/mapConfig';
import PortalTileLayer from '../Map/PortalTileLayer';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const NOMINATIM_HEADERS = { 'Accept-Language': 'pl' };

// Klik na mapie wskazuje miejsce problemu
const ClickCapture = ({ onPick }) => {
    useMapEvents({
        click(e) {
            onPick([e.latlng.lat, e.latlng.lng]);
        },
    });
    return null;
};

// Wyśrodkowanie mapy na wybranej lokalizacji
const Recenter = ({ location }) => {
    const map = useMap();
    useEffect(() => {
        if (location) {
            map.setView(location, Math.max(map.getZoom(), 16));
        }
    }, [location, map]);
    return null;
};

/** Animowany, przeciągalny marker wskaźnika lokalizacji (spec: „красивый кастомный
    анимированный маркер, который можно плавно перетаскивать”). */
const createAnimatedMarkerIcon = () => {
    return L.divIcon({
        className: '',
        html: `
            <div style="position:relative; width:44px; height:52px; animation: markerFloat 2.4s ease-in-out infinite;">
                <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 6px 10px rgba(13,148,136,0.45));">
                    <path d="M22 2C12.6 2 5 9.6 5 19c0 12.4 17 31 17 31s17-18.6 17-31C39 9.6 31.4 2 22 2z" fill="#0D9488" stroke="#FFFFFF" stroke-width="3"/>
                    <circle cx="22" cy="19" r="6.5" fill="#FFFFFF"/>
                </svg>
            </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 52],
    });
};

const StepLocation = ({ location, onChange }) => {
    const [search, setSearch] = useState('');
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [geoError, setGeoError] = useState(null);
    const [address, setAddress] = useState(null);
    const resultsRef = useRef(null);

    // Reverse geocoding — dokładny adres pod wskazanym punktem
    useEffect(() => {
        if (!location) { setAddress(null); return; }
        const [lat, lng] = location;
        const ctrl = new AbortController();

        fetch(
            `${NOMINATIM_URL}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=pl&addressdetails=1`,
            { headers: NOMINATIM_HEADERS, signal: ctrl.signal }
        )
            .then((r) => r.ok ? r.json() : null)
            .then((data) => {
                if (data) {
                    setAddress(data.display_name);
                    // Zwracamy tablicę lokalizacji oraz pełny obiekt danych adresowych z OSM do nadrzędnego formularza
                    onChange(location, data);
                }
            })
            .catch(() => {});
        return () => ctrl.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location]);

    // Autouzupełnianie adresu (Nominatim, debounced) — sugestie na bieżąco
    const runAutocomplete = useRef(
        debounce(async (query) => {
            if (!query || query.trim().length < 3) {
                setResults([]);
                setSearching(false);
                return;
            }
            setSearching(true);
            try {
                const res = await fetch(
                    `${NOMINATIM_URL}/search?format=jsonv2&q=${encodeURIComponent(query + ', Wrocław')}&addressdetails=1&limit=6&viewbox=16.80,51.25,17.30,50.95&bounded=1`,
                    { headers: NOMINATIM_HEADERS }
                );
                const data = await res.json();
                setResults(Array.isArray(data) ? data : []);
            } catch {
                setResults([]);
            } finally {
                setSearching(false);
            }
        }, 450)
    ).current;

    useEffect(() => () => runAutocomplete.cancel(), [runAutocomplete]);

    const handleSearchInput = (e) => {
        const value = e.target.value;
        setSearch(value);
        runAutocomplete(value);
    };

    const pickResult = (r) => {
        onChange([parseFloat(r.lat), parseFloat(r.lon)], r);
        setResults([]);
        setSearch(r.display_name);
    };

    const useMyLocation = () => {
        if (!navigator.geolocation) {
            setGeoError('Twoja przeglądarka nie wspiera geolokalizacji.');
            return;
        }
        setGeoError(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                onChange([pos.coords.latitude, pos.coords.longitude], null);
            },
            () => {
                setGeoError('Nie udało się pobrać lokalizacji. Wybierz miejsce na mapie ręcznie.');
            },
            { timeout: 8000 }
        );
    };

    const markerIcon = createAnimatedMarkerIcon();

    return (
        <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
                Wskaż miejsce problemu klikając na mapie, przeciągając pinezkę lub wpisując adres.
            </Typography>

            {/* Wyszukiwarka z autouzupełnianiem Nominatim */}
            <Box sx={{ position: 'relative' }}>
                <TextField
                    placeholder="Wpisz ulicę i numer we Wrocławiu..."
                    value={search}
                    onChange={handleSearchInput}
                    fullWidth
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                {searching ? <CircularProgress size={20} /> : <SearchIcon color="action" />}
                            </InputAdornment>
                        ),
                        endAdornment: search && (
                            <InputAdornment position="end">
                                <IconButton onClick={() => { setSearch(''); setResults([]); }}>
                                    <ClearIcon />
                                </IconButton>
                            </InputAdornment>
                        )
                    }}
                />
                {results.length > 0 && (
                    <Paper
                        ref={resultsRef}
                        sx={{
                            position: 'absolute',
                            top: '100%',
                            left: 0, right: 0,
                            mt: 0.5,
                            maxHeight: 220,
                            overflow: 'auto',
                            zIndex: 1500,
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 2,
                            boxShadow: 'var(--shadow-card-hover)',
                        }}
                    >
                        <List dense>
                            {results.map((r) => (
                                <ListItemButton key={r.place_id} onClick={() => pickResult(r)}>
                                    <ListItemText
                                        primary={r.display_name}
                                        primaryTypographyProps={{ variant: 'body2' }}
                                    />
                                </ListItemButton>
                            ))}
                        </List>
                    </Paper>
                )}
            </Box>

            <Button startIcon={<MyLocationIcon />} variant="outlined" onClick={useMyLocation} fullWidth>
                Moja lokalizacja
            </Button>

            {geoError && <Alert severity="warning">{geoError}</Alert>}

            {/* Kolorowa, duża mapa ze skróconymi narożnikami, cieniem i przeciągalną pinezką */}
            <Box sx={{
                height: 380,
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(15, 23, 42, 0.08)',
                boxShadow: '0 18px 44px -16px rgba(15, 23, 42, 0.28)',
                position: 'relative',
            }}>
                <MapContainer
                    center={location || WROCLAW_CENTER || [51.107883, 17.038538]}
                    zoom={location ? 16 : DEFAULT_ZOOM || 12}
                    style={{ height: '100%', width: '100%' }}
                
        maxZoom={MAP_CONTAINER_MAX_ZOOM}>
                    <PortalTileLayer />
                    <ClickCapture onPick={(latlng) => onChange(latlng, null)} />
                    {location && markerIcon && (
                        <Marker
                            position={location}
                            icon={markerIcon}
                            draggable
                            eventHandlers={{
                                dragend: (e) => {
                                    const { lat, lng } = e.target.getLatLng();
                                    onChange([lat, lng], null);
                                },
                            }}
                        />
                    )}
                    <Recenter location={location} />
                </MapContainer>
            </Box>

            {address && (
                <Alert severity="info" icon={false} sx={{ borderRadius: 2 }}>
                    <Typography variant="caption" display="block" color="text.secondary">Wybrany adres:</Typography>
                    <Typography variant="body2" fontWeight={500}>{address}</Typography>
                </Alert>
            )}
        </Stack>
    );
};

export default StepLocation;
