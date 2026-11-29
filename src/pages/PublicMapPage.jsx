// PublicMapPage.jsx — pełnoekranowa mapa zgłoszeń pod globalnym headerem.
// Pływające panele: filtry (statusy + kategorie z API), zoom, własna lokalizacja,
// reset. Karta dolna (bottom sheet) nie blokuje mapy — wrapper pointer-events-none.
// Faza 3 (WCAG 2.1 AA): przełącznik widoku „Mapa / Lista (dostępna z klawiatury)”
// z tymi samymi filtrami i działaniami — pełny scenariusz dla użytkownika bez
// myszy i z czytnikiem ekranu; licznik zgłoszeń w regionie aria-live.
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
    Box, IconButton, Fab, Stack, Typography, Checkbox, Button, Tooltip,
    FormGroup, FormControlLabel, Chip, Divider, Skeleton, Paper,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import TuneIcon from '@mui/icons-material/Tune';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RestartAltOutlinedIcon from '@mui/icons-material/RestartAltOutlined';
import MapIcon from '@mui/icons-material/Map';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

import ReportMap from '../components/Map/ReportMap';
import PropertyBottomSheet from '../components/Map/PropertyBottomSheet';
import { STATUS_LABELS, STATUS_COLORS } from '../config/mapConfig';
import { complaintService } from '../services/complaintService';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { visuallyHidden } from '../utils/a11y';

const ALL_STATUSES = ['NEW', 'ROUTED', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'];

// Wysokość globalnego headera (sticky Navbar): 68 px desktop / 62 px mobile
const HEADER_OFFSET = { xs: 62, md: 68 };

const PublicMapPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { t, tStatus, tCategory } = useLanguage();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    // Faza 3: tryb przeglądania — „mapa” (domyślny) lub „lista” dostępna z klawiatury
    const [view, setView] = useState('mapa');
    // Domyślnie wszystkie statusy — filtrów brak, badge „Filtry” wyzerowany
    const [visibleStatuses, setVisibleStatuses] = useState(ALL_STATUSES);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [categories, setCategories] = useState([]);
    const [locating, setLocating] = useState(false);
    const mapRef = useRef(null);

    useEffect(() => {
        complaintService.getCategories()
            .then((data) => setCategories(Array.isArray(data) ? data : []))
            .catch(() => setCategories([]));
    }, []);

    const handleBoundsChange = useCallback(async (bounds) => {
        setLoading(true);
        try {
            const data = await complaintService.getMapReports(bounds);
            setReports(data);
        } catch (error) {
            console.error('Failed to load reports for map:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleMapReady = useCallback((map) => {
        mapRef.current = map;
    }, []);

    const filteredReports = useMemo(() => reports.filter((r) => {
        if (!visibleStatuses.includes(r.status)) return false;
        if (categoryFilter && r.category !== categoryFilter) return false;
        return true;
    }), [reports, visibleStatuses, categoryFilter]);

    const activeFilterCount = (ALL_STATUSES.length - visibleStatuses.length) + (categoryFilter ? 1 : 0);

    const resetFilters = () => {
        setVisibleStatuses(ALL_STATUSES);
        setCategoryFilter('');
    };

    const toggleStatus = (key) => {
        setVisibleStatuses((prev) => (prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]));
    };

    // Zoom przez instancję mapy (-floating panel po prawej)
    const zoom = (dir) => mapRef.current?.setZoom(mapRef.current.getZoom() + dir);

    // Prawdziwa geolokalizacja przeglądarki — przelot na pozycję użytkownika
    const locateMe = () => {
        if (!mapRef.current) return;
        if (!navigator.geolocation) {
            alert('Twoja przeglądarka nie wspiera geolokalizacji');
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLocating(false);
                mapRef.current?.flyTo([pos.coords.latitude, pos.coords.longitude], 15, { duration: 1.2 });
            },
            () => {
                setLocating(false);
                alert('Nie udało się pobrać lokalizacji — sprawdź zgody przeglądarki.');
            },
            { timeout: 8000 },
        );
    };

    // Reset widoku na centrum Wrocławia
    const resetView = () => {
        mapRef.current?.flyTo([51.1079, 17.0385], 13, { duration: 0.8 });
    };

    // Kliknięcie markera -> otwórz bottom sheet z danymi tego zgłoszenia
    const handleMarkerClick = async (report) => {
        let author = null;
        if (user?.isAdmin) {
            try {
                const detail = await adminService.getReportById(report.id);
                author = detail.author;
            } catch (e) {
                console.error('Failed to fetch author:', e);
            }
        }
        setSelected({
            id: report.id,
            title: report.title,
            description: report.description,
            status: report.status,
            category: report.category,
            createdAt: report.createdAt,
            address: `${report.address?.street ? `${report.address.street} ${report.address.houseNumber || ''}`.trim() : (report.address?.displayName || 'Brak adresu')} • ${new Date(report.createdAt).toLocaleDateString()}`,
            author,
        });
    };

    return (
        <Box
            sx={{
                position: 'relative',
                height: { xs: `calc(100dvh - ${HEADER_OFFSET.xs}px)`, md: `calc(100dvh - ${HEADER_OFFSET.md}px)` },
                overflow: 'hidden',
                bgcolor: '#DDE6EA',
            }}
        >
            {/* Nagłówek strony — wizualnie ukryty, unikalny h1 dla czytników ekranu */}
            <Typography component="h1" sx={visuallyHidden}>{t('a11y.mapa.pageTitle')}</Typography>

            {/* ===== Pływający panel lewy: zamknięcie + filtry =====
                 Renderowany przed mapą, aby przycisk zamknięcia był pierwszym
                 przyciskiem w DOM (spójność z testem nawigacji). */}
            <Box
                sx={{
                    position: 'absolute',
                    top: 12, left: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.25,
                    pointerEvents: 'none',
                    zIndex: 1000,
                    maxWidth: 'min(320px, calc(100% - 24px))',
                }}
            >
                <Tooltip title="Wróć na stronę główną">
                    <IconButton
                        onClick={() => navigate('/')}
                        aria-label="Zamknij mapę"
                        sx={{ bgcolor: '#fff', boxShadow: 'var(--shadow-card)', pointerEvents: 'auto', '&:hover': { bgcolor: 'var(--bg-secondary)' } }}
                    >
                        <CloseIcon />
                    </IconButton>
                </Tooltip>

                <Tooltip title={filtersOpen ? 'Ukryj filtry' : `Filtry${activeFilterCount ? ` (aktywne: ${activeFilterCount})` : ''}`}>
                    <Fab
                        size="medium"
                        aria-label="Filtry"
                        onClick={() => setFiltersOpen((o) => !o)}
                        sx={{
                            bgcolor: '#fff',
                            boxShadow: 'var(--shadow-card)',
                            pointerEvents: 'auto',
                            color: activeFilterCount ? 'var(--accent-turquoise-hover)' : 'var(--text-primary)',
                            position: 'relative',
                        }}
                    >
                        <TuneIcon />
                        {activeFilterCount > 0 && (
                            <Box sx={{
                                position: 'absolute', top: -4, right: -4,
                                bgcolor: 'var(--accent-turquoise)', color: '#fff',
                                borderRadius: 999, fontSize: 11, fontWeight: 800,
                                minWidth: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                px: 0.5,
                            }}>
                                {activeFilterCount}
                            </Box>
                        )}
                    </Fab>
                </Tooltip>

                {/* Karta filtrów */}
                {filtersOpen && (
                    <Box sx={{
                        pointerEvents: 'auto',
                        bgcolor: '#fff',
                        borderRadius: 'var(--radius-card)',
                        boxShadow: 'var(--shadow-card-hover)',
                        border: '1px solid rgba(15, 23, 42, 0.07)',
                        p: 1.75,
                        maxHeight: 'calc(100% - 140px)',
                        overflowY: 'auto',
                    }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.75 }}>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                Filtry zgłoszeń
                            </Typography>
                            <Button
                                size="small"
                                startIcon={<FilterAltOffOutlinedIcon sx={{ fontSize: 15 }} />}
                                onClick={resetFilters}
                                sx={{ textTransform: 'none', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
                            >
                                Reset
                            </Button>
                        </Stack>
                        <Divider sx={{ mb: 1 }} />
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-secondary)', display: 'block', mb: 0.5 }}>
                            STATUSY
                        </Typography>
                        <FormGroup sx={{ mb: 1.25 }}>
                            {ALL_STATUSES.map((key) => (
                                <FormControlLabel
                                    key={key}
                                    control={
                                        <Checkbox
                                            size="small"
                                            checked={visibleStatuses.includes(key)}
                                            onChange={() => toggleStatus(key)}
                                            sx={{
                                                color: STATUS_COLORS[key],
                                                py: 0.25,
                                                '&.Mui-checked': { color: STATUS_COLORS[key] },
                                            }}
                                        />
                                    }
                                    label={<Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>{STATUS_LABELS[key]}</Typography>}
                                    sx={{ mr: 0 }}
                                />
                            ))}
                        </FormGroup>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-secondary)', display: 'block', mb: 0.75 }}>
                            KATEGORIA
                        </Typography>
                        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                            <Chip
                                size="small"
                                label="Wszystkie"
                                onClick={() => setCategoryFilter('')}
                                sx={{
                                    fontWeight: 700,
                                    bgcolor: categoryFilter === '' ? 'var(--accent-turquoise)' : 'var(--bg-secondary)',
                                    color: categoryFilter === '' ? '#fff' : 'var(--text-secondary)',
                                }}
                            />
                            {categories.map((c) => (
                                <Chip
                                    key={c.id}
                                    size="small"
                                    label={c.label}
                                    onClick={() => setCategoryFilter(c.id)}
                                    sx={{
                                        fontWeight: 700,
                                        whiteSpace: 'nowrap',
                                        bgcolor: categoryFilter === c.id ? (c.color || 'var(--accent-turquoise)') : '#fff',
                                        color: categoryFilter === c.id ? '#fff' : 'var(--text-primary)',
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                    }}
                                />
                            ))}
                        </Stack>
                    </Box>
                )}
            </Box>



            {/* ===== Przełącznik widoku: Mapa / Lista (WCAG — pełna alternatywa mapy) =====
                 Po panelu lewym w DOM: przycisk zamknięcia mapy pozostaje pierwszym
                 przyciskiem strony (spójność z testem nawigacji). */}
            <Box sx={{
                position: 'absolute',
                top: 12, left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1000,
                display: 'flex',
                bgcolor: '#fff',
                borderRadius: '12px',
                boxShadow: 'var(--shadow-card)',
                border: '1px solid rgba(15, 23, 42, 0.08)',
                p: 0.5,
                maxWidth: 'calc(100% - 24px)',
            }} role="group" aria-label={t('a11y.mapa.viewLabel')}>
                <Button
                    size="small"
                    aria-pressed={view === 'mapa'}
                    onClick={() => setView('mapa')}
                    startIcon={<MapIcon sx={{ fontSize: 18 }} />}
                    sx={{
                        textTransform: 'none', fontWeight: 800, borderRadius: '10px',
                        px: { xs: 1.25, sm: 2 },
                        minWidth: 0, whiteSpace: 'nowrap',
                        bgcolor: view === 'mapa' ? 'var(--accent-turquoise)' : 'transparent',
                        color: view === 'mapa' ? '#fff' : 'var(--text-primary)',
                        '&:hover': { bgcolor: view === 'mapa' ? 'var(--accent-turquoise-hover)' : 'var(--bg-secondary)' },
                    }}
                >
                    {t('a11y.mapa.viewMap')}
                </Button>
                <Button
                    size="small"
                    aria-pressed={view === 'lista'}
                    onClick={() => setView('lista')}
                    startIcon={<FormatListBulletedIcon sx={{ fontSize: 18 }} />}
                    sx={{
                        textTransform: 'none', fontWeight: 800, borderRadius: '10px',
                        px: { xs: 1.25, sm: 2 },
                        minWidth: 0, whiteSpace: 'nowrap',
                        bgcolor: view === 'lista' ? 'var(--accent-turquoise)' : 'transparent',
                        color: view === 'lista' ? '#fff' : 'var(--text-primary)',
                        '&:hover': { bgcolor: view === 'lista' ? 'var(--accent-turquoise-hover)' : 'var(--bg-secondary)' },
                    }}
                >
                    {t('a11y.mapa.viewList')}
                </Button>
            </Box>

            {/* ===== Pływający panel prawy: zoom / lokalizacja / reset widoku =====
                 Tylko w trybie mapy — w widoku listy sterowanie mapą nie ma sensu. */}
            {view === 'mapa' && (
            <Stack
                spacing={1.25}
                sx={{
                    position: 'absolute',
                    top: 12, right: 12,
                    zIndex: 1000,
                    pointerEvents: 'none',
                    alignItems: 'flex-end',
                }}
            >
                <Stack direction="row" spacing={1} sx={{ pointerEvents: 'auto' }}>
                    <Fab size="small" sx={{ bgcolor: '#fff', boxShadow: 'var(--shadow-card)' }} aria-label="Przybliż" onClick={() => zoom(1)}>
                        <AddIcon sx={{ color: 'var(--text-navy)' }} />
                    </Fab>
                    <Fab size="small" sx={{ bgcolor: '#fff', boxShadow: 'var(--shadow-card)' }} aria-label="Oddal" onClick={() => zoom(-1)}>
                        <RemoveIcon sx={{ color: 'var(--text-navy)' }} />
                    </Fab>
                </Stack>
                <Stack direction="row" spacing={1} sx={{ pointerEvents: 'auto' }}>
                    <Tooltip title="Wyśrodkuj na Wrocławiu">
                        <Fab size="small" sx={{ bgcolor: '#fff', boxShadow: 'var(--shadow-card)' }} aria-label="Reset widoku" onClick={resetView}>
                            <RestartAltOutlinedIcon sx={{ color: 'var(--text-navy)' }} />
                        </Fab>
                    </Tooltip>
                    <Tooltip title="Pokaż moją lokalizację">
                        <Fab size="medium" sx={{ bgcolor: '#fff', boxShadow: 'var(--shadow-card)' }} aria-label="Moja lokalizacja" onClick={locateMe}>
                            {locating
                                ? <Box component="span" sx={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid', borderColor: 'var(--accent-turquoise)', borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
                                : <MyLocationIcon sx={{ color: 'var(--accent-turquoise-hover)' }} />}
                        </Fab>
                    </Tooltip>
                </Stack>
            </Stack>
            )}



            {/* Licznik zgłoszeń w widoku — region aria-live: zmiany filtra i widoku
                odczytuje czytnik ekranu (WCAG 4.1.3 Status Messages) */}
            <Box sx={{
                position: 'absolute',
                bottom: 12, left: 12,
                zIndex: 1000,
                pointerEvents: 'none',
                bgcolor: 'rgba(255,255,255,0.92)',
                backdropFilter: 'blur(6px)',
                borderRadius: 999,
                px: 1.5, py: 0.75,
                boxShadow: 'var(--shadow-card)',
            }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }} role="status" aria-live="polite">
                    {loading
                        ? t('a11y.mapa.loadingReports')
                        : t('a11y.mapa.reportsInView', { count: filteredReports.length })}
                </Typography>
            </Box>



            {/* Mapa — globalny header pozostaje widoczny nad nią (tylko tryb mapy) */}
            {view === 'mapa' && (
                <ReportMap
                    reports={filteredReports}
                    onMarkerClick={handleMarkerClick}
                    onBoundsChange={handleBoundsChange}
                    onMapReady={handleMapReady}
                />
            )}

            {/* ===== Widok listy — pełna dostępna z klawiatury alternatywa mapy =====
                Te same dane i filtry co mapa: każdy scenariusz (filtr → wybór →
                szczegóły) da się przejść bez myszy i z czytnikiem ekranu. */}
            {view === 'lista' && (
                <Box
                    component="section"
                    aria-label={t('a11y.mapa.listTitle')}
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        overflowY: 'auto',
                        bgcolor: 'var(--bg-primary)',
                        px: { xs: 1.5, md: 3 },
                        py: { xs: 8, md: 9 },
                    }}
                >
                    <Stack spacing={2} sx={{ maxWidth: 760, mx: 'auto', mb: 2 }}>
                        <Typography component="h2" variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)', fontSize: { xs: '1.35rem', md: '1.7rem' } }}>
                            {t('a11y.mapa.listTitle')}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                            {t('a11y.mapa.listHint')}
                        </Typography>
                    </Stack>

                    {!loading && filteredReports.length === 0 && (
                        <Typography role="status" aria-live="polite" sx={{ maxWidth: 760, mx: 'auto', color: 'var(--text-secondary)' }}>
                            {t('a11y.mapa.listEmpty')}
                        </Typography>
                    )}

                    <Stack spacing={1.5} sx={{ maxWidth: 760, mx: 'auto' }}>
                        {filteredReports.map((report) => (
                            <Paper
                                key={report.id}
                                component="article"
                                aria-labelledby={`map-list-item-${report.id}`}
                                sx={{
                                    p: { xs: 1.75, md: 2.25 },
                                    borderRadius: 'var(--radius-card)',
                                    border: '1px solid rgba(15, 23, 42, 0.08)',
                                    boxShadow: 'var(--shadow-card)',
                                    bgcolor: '#fff',
                                }}
                            >
                                <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1.25, md: 2 }} alignItems={{ md: 'center' }}>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Stack direction="row" spacing={0.75} sx={{ mb: 0.75, flexWrap: 'wrap', gap: 0.5 }}>
                                            <Chip
                                                label={tStatus(report.status)}
                                                size="small"
                                                sx={{
                                                    bgcolor: `${STATUS_COLORS[report.status] || '#757575'}1A`,
                                                    color: STATUS_COLORS[report.status] || '#757575',
                                                    fontWeight: 800,
                                                    whiteSpace: 'nowrap',
                                                }}
                                            />
                                            <Chip label={tCategory(report.category)} size="small" variant="outlined" sx={{ whiteSpace: 'nowrap' }} />
                                        </Stack>
                                        <Typography
                                            component="h3"
                                            id={`map-list-item-${report.id}`}
                                            sx={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '1rem', mb: 0.5 }}
                                        >
                                            {report.title}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', mb: 0.5 }}>
                                            {report.address?.displayName
                                                || (report.address?.street ? `${report.address.street} ${report.address.houseNumber || ''}`.trim() : '')}
                                        </Typography>
                                        {report.createdAt && (
                                            <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>
                                                {new Date(report.createdAt).toLocaleDateString('pl-PL')}
                                            </Typography>
                                        )}
                                    </Box>
                                    <Button
                                        variant="contained"
                                        component={RouterLink}
                                        to={`/zgloszenie/${report.id}`}
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            bgcolor: 'var(--accent-turquoise)',
                                            fontWeight: 800,
                                            textTransform: 'none',
                                            alignSelf: { md: 'center' },
                                            flexShrink: 0,
                                            '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                        }}
                                    >
                                        {t('a11y.mapa.openReport')}
                                    </Button>
                                </Stack>
                            </Paper>
                        ))}
                    </Stack>
                </Box>
            )}

            {/* Dolna karta szczegółów — nie blokuje przesuwania mapy */}
            <PropertyBottomSheet
                open={Boolean(selected)}
                onClose={() => setSelected(null)}
                property={selected}
                nearbyItems={selected?.nearby ?? []}
                onSelect={() => {
                    navigate('/nowe-zgloszenie', {
                        state: { prefilledLocation: selected },
                    });
                }}
            />
        </Box>
    );
};

export default PublicMapPage;
