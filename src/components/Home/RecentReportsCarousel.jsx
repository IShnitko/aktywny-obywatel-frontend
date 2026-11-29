import { useNavigate } from 'react-router-dom';
import {
    Box, Card, CardContent, Typography, Chip, Stack, IconButton
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArchiveIcon from '@mui/icons-material/Archive';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArrowRightIcon from '@mui/icons-material/ArrowRight';
import WhatshotIcon from '@mui/icons-material/Whatshot';
import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { STATUS_COLORS } from '../../config/mapConfig';
import { getCategoryIcon } from '../../config/categoryIcons';
import usePortalData from '../../hooks/usePortalData';
import { useLanguage } from '../../i18n/LanguageContext';
import ReportPhoto from '../Common/ReportPhoto';

const buildRecent = (reports) =>
    [...reports].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 8);

const buildPopular = (reports) =>
    [...reports].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0)).slice(0, 8);

// Próg w pikselach, poniżej którego mousedown→mouseup traktujemy jako klik (a nie drag)
const DRAG_THRESHOLD_PX = 5;

const RecentReportsCarousel = () => {
    const navigate = useNavigate();
    const { t, tCategory, tStatus } = useLanguage();
    // Wspólny cache usePortalData — bez duplikującego fetcha getAll na starcie
    const { complaints: reports, loading } = usePortalData();
    const [tab, setTab] = useState(() => sessionStorage.getItem('homeTab') || 'recent');
    const [showArchived, setShowArchived] = useState(false);

    // Stan drag-to-scroll dla myszki
    const scrollRef = useRef(null);
    const dragState = useRef({ isDown: false, startX: 0, startScrollLeft: 0, moved: false });
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        sessionStorage.setItem('homeTab', tab);
    }, [tab]);

    const items = useMemo(() => {
        const filtered = showArchived ? reports : reports.filter(r => r.status !== 'ARCHIVED');
        const base = tab === 'recent' ? buildRecent(filtered) : buildPopular(filtered);
        // Zgłoszenia pilne unoszą się na górze listy (spec: „поднимать её выше в списках”)
        return [...base].sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0));
    }, [reports, tab, showArchived]);

    const scrollByCards = (dir) => {
        scrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
    };

    // ---------------------------------------------------------------------------
    // Drag-to-scroll: przeciąganie kontenera myszką. Klik na karcie działa normalnie,
    // bo ruch < DRAG_THRESHOLD_PX nie blokuje zdarzenia click.
    // ---------------------------------------------------------------------------
    const onDragStart = useCallback((e) => {
        if (e.button !== 0) return;
        const node = scrollRef.current;
        if (!node) return;
        dragState.current = {
            isDown: true,
            startX: e.pageX,
            startScrollLeft: node.scrollLeft,
            moved: false,
        };
    }, []);

    const onDragMove = useCallback((e) => {
        const state = dragState.current;
        const node = scrollRef.current;
        if (!state.isDown || !node) return;
        const delta = e.pageX - state.startX;
        if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD_PX) {
            state.moved = true;
            setDragging(true); // grab tylko przy realnym przeciągnięciu
        }
        if (state.moved) node.scrollLeft = state.startScrollLeft - delta;
    }, []);

    const endDrag = useCallback(() => {
        dragState.current.isDown = false;
        setDragging(false);
    }, []);

    const suppressClickAfterDrag = useCallback((e) => {
        // Po realnym przeciągnięciu (> próg) pożeramy click, aby nie otwierać zgłoszenia
        if (dragState.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragState.current.moved = false;
        }
    }, []);

    const openOnMap = (report) => {
        navigate(`/zgloszenie/${report.id}`);
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, mb: 1 }}>
                <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                        {t('home.sections.reportsNearby')}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                        {t('home.sections.reportsNearbySubtitle')}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    {/* Strzałki przewijania */}
                    <IconButton
                        size="small"
                        onClick={() => scrollByCards(-1)}
                        aria-label="Przewiń w lewo"
                        sx={{
                            bgcolor: '#FFFFFF',
                            border: '1px solid rgba(15, 23, 42, 0.1)',
                            boxShadow: 'var(--shadow-card)',
                            '&:hover': { color: 'var(--accent-turquoise-hover)' },
                        }}
                    >
                        <ChevronLeftIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => scrollByCards(1)}
                        aria-label="Przewiń w prawo"
                        sx={{
                            bgcolor: '#FFFFFF',
                            border: '1px solid rgba(15, 23, 42, 0.1)',
                            boxShadow: 'var(--shadow-card)',
                            '&:hover': { color: 'var(--accent-turquoise-hover)' },
                        }}
                    >
                        <ChevronRightIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => setShowArchived(!showArchived)}
                        sx={{
                            bgcolor: showArchived ? 'var(--accent-turquoise)' : '#FFFFFF',
                            color: showArchived ? 'white' : 'var(--accent-turquoise-hover)',
                            boxShadow: 'var(--shadow-card)',
                            border: showArchived ? 'none' : '1px solid rgba(20, 184, 166, 0.3)',
                            '&:hover': { bgcolor: showArchived ? 'var(--accent-turquoise-hover)' : 'rgba(20, 184, 166, 0.08)' }
                        }}
                        title={t('home.sections.showArchived')}
                    >
                        <ArchiveIcon fontSize="small" />
                    </IconButton>
                    <Box sx={{
                        display: 'flex',
                        position: 'relative',
                        bgcolor: '#FFFFFF',
                        borderRadius: 999,
                        p: 0.5,
                        boxShadow: 'var(--shadow-card)',
                        border: '1px solid rgba(20, 184, 166, 0.25)'
                    }}>
                        {/* Przesuwane tło aktywnej zakładki */}
                        <Box
                            sx={{
                                position: 'absolute',
                                top: 4, bottom: 4, left: 4,
                                width: 'calc(50% - 4px)',
                                bgcolor: 'var(--accent-turquoise)',
                                borderRadius: 999,
                                boxShadow: '0 2px 8px rgba(20, 184, 166, 0.4)',
                                transition: 'transform 0.25s cubic-bezier(0.4, 0.0, 0.2, 1)',
                                transform: tab === 'recent' ? 'translateX(0)' : 'translateX(100%)',
                                zIndex: 1
                            }}
                        />

                        <Typography
                            variant="caption"
                            fontWeight={tab === 'recent' ? 700 : 500}
                            sx={{
                                flex: 1, textAlign: 'center', minWidth: 96,
                                px: 1.5, py: 0.75, cursor: 'pointer',
                                color: tab === 'recent' ? '#FFFFFF' : 'var(--text-secondary)',
                                zIndex: 2,
                                transition: 'color 0.25s ease-in-out'
                            }}
                            onClick={() => setTab('recent')}
                        >
                            {t('home.sections.tabRecent')}
                        </Typography>

                        <Typography
                            variant="caption"
                            fontWeight={tab === 'popular' ? 700 : 500}
                            sx={{
                                flex: 1, textAlign: 'center', minWidth: 96,
                                px: 1.5, py: 0.75, cursor: 'pointer',
                                color: tab === 'popular' ? '#FFFFFF' : 'var(--text-secondary)',
                                zIndex: 2,
                                transition: 'color 0.25s ease-in-out'
                            }}
                            onClick={() => setTab('popular')}
                        >
                            {t('home.sections.tabPopular')}
                        </Typography>
                    </Box>
                </Box>
            </Box>

            {/* Kontener karuzeli: gładki scroll-behavior + mandatory scroll-snap + stylowy
                poziomy scrollbar (klasa .ao-carousel w index.css). Wewnętrzny padding +
                ujemny margines, żeby cień hover na kartach nie był obcinany przez overflow-x */}
            <Box
                ref={scrollRef}
                className="ao-carousel"
                onMouseDown={onDragStart}
                onMouseMove={onDragMove}
                onMouseUp={endDrag}
                onMouseLeave={endDrag}
                sx={{
                    display: 'flex',
                    overflowX: 'auto',
                    gap: 2,
                    pb: 1.5,
                    cursor: dragging ? 'grabbing' : 'grab',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    py: 3,
                    px: 1.5,
                    my: -1.5,
                }}
            >
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <Card
                            key={i}
                            className="ao-carousel-card"
                            sx={{
                                minWidth: 280,
                                maxWidth: 300,
                                opacity: 0.7,
                                borderRadius: 'var(--radius-card)',
                            }}
                        >
                            <CardContent sx={{ p: 2 }}>
                                <Box sx={{ width: 60, height: 24, bgcolor: '#E2E8F0', borderRadius: 1, mb: 1.5 }} />
                                <Box sx={{ width: '80%', height: 20, bgcolor: '#E2E8F0', mb: 1 }} />
                            </CardContent>
                        </Card>
                    ))
                ) : items.length === 0 ? (
                    <Typography variant="body2" color="var(--text-secondary)" sx={{ pl: 0.5 }}>
                        {t('home.sections.noReportsNearby')}
                    </Typography>
                ) : (
                    <>
                    {items.map((r) => {
                        const { Icon, color: catColor } = getCategoryIcon(r.category);
                        return (
                            <Card
                                key={r.id}
                                className="ao-carousel-card group"
                                onClick={(e) => {
                                    suppressClickAfterDrag(e);
                                    openOnMap(r);
                                }}
                                sx={{
                                    minWidth: 280,
                                    maxWidth: 300,
                                    cursor: 'pointer',
                                    pointerEvents: dragging ? 'none' : 'auto',
                                    border: r.urgent ? '2px solid #EF4444' : '1px solid rgba(15, 23, 42, 0.06)',
                                    borderRadius: 'var(--radius-card)',
                                    bgcolor: 'var(--surface-white)',
                                    overflow: 'hidden',
                                    transition: 'transform 0.2s, box-shadow 0.2s',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: 'var(--shadow-card-hover)',
                                    },
                                }}
                            >
                                {/* Zdjęcie zgłoszenia — załącznik z bazy lub tematyczna fotoplastyka */}
                                <ReportPhoto report={r} height={150} />

                                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                    <Stack direction="column" spacing={0.5}>
                                        <Stack direction="row" alignItems="center" spacing={1}>
                                            {/* Tematyczna ikona kategorii na kolorowej podkładce */}
                                            <Box
                                                sx={{
                                                    width: 30, height: 30, borderRadius: '9px', flexShrink: 0,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    bgcolor: `${catColor}1A`,
                                                    color: catColor,
                                                }}
                                            >
                                                <Icon size={17} strokeWidth={2.1} />
                                            </Box>
                                            <Typography variant="caption" color="var(--text-secondary)" noWrap sx={{ flex: 1 }}>
                                                {tCategory(r.category)}
                                            </Typography>
                                            {r.urgent && (
                                                // Pulsujący czerwony badge pilności
                                                <Chip
                                                    size="small"
                                                    icon={<WhatshotIcon sx={{ fontSize: '0.8rem !important', color: '#fff !important' }} />}
                                                    label="PILNE"
                                                    sx={{
                                                        height: 22,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 800,
                                                        bgcolor: '#EF4444',
                                                        color: '#fff',
                                                        animation: 'urgentPulse 1.8s ease-in-out infinite',
                                                        '& .MuiChip-icon': { color: '#fff' },
                                                    }}
                                                />
                                            )}
                                        </Stack>
                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ color: 'var(--text-primary)' }}>
                                                {r.title}
                                            </Typography>
                                            <Stack direction="row" alignItems="center" spacing={0.25} sx={{ mt: 0.25, color: 'var(--text-secondary)' }}>
                                                <LocationOnIcon sx={{ fontSize: 12 }} />
                                                <Typography variant="caption" noWrap>
                                                    {r.address?.street ? `${r.address.street} ${r.address.houseNumber || ''}`.trim() : (r.address?.displayName || t('common.noAddress'))}
                                                </Typography>
                                            </Stack>
                                        </Box>
                                    </Stack>

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        sx={{ mt: 1.25 }}
                                    >
                                        {/* Pastelowy badge statusu w kolorze markera z mapy */}
                                        <Chip
                                            label={tStatus(r.status)}
                                            size="small"
                                            sx={{
                                                bgcolor: `${STATUS_COLORS[r.status] || '#757575'}1A`,
                                                color: STATUS_COLORS[r.status] || '#757575',
                                                fontWeight: 700,
                                                height: 22,
                                            }}
                                        />
                                        {tab === 'popular' ? (
                                            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'var(--text-secondary)' }}>
                                                <VisibilityIcon sx={{ fontSize: 14 }} />
                                                <Typography variant="caption" fontWeight={600}>
                                                    {r.viewCount || 0}
                                                </Typography>
                                            </Stack>
                                        ) : (
                                            <Typography variant="caption" color="var(--text-secondary)">
                                                {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : t('common.noAddress')}
                                            </Typography>
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        );
                    })}

                        {/* Finałowy kafel: przejście do wszystkich zgłoszeń */}
                        <Card
                            className="ao-carousel-card"
                            onClick={() => navigate('/zgloszenia')}
                            sx={{
                                minWidth: 280,
                                maxWidth: 300,
                                cursor: 'pointer',
                                pointerEvents: dragging ? 'none' : 'auto',
                                borderRadius: 'var(--radius-card)',
                                background: 'linear-gradient(135deg, #2DD4BF 0%, #14B8A6 55%, #0D9488 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'transform 0.2s, box-shadow 0.2s',
                                boxShadow: '0 14px 34px -10px rgba(20, 184, 166, 0.55)',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: '0 20px 44px -10px rgba(20, 184, 166, 0.65)',
                                },
                            }}
                        >
                            <CardContent sx={{ textAlign: 'center', py: 4, color: '#fff' }}>
                                <Box
                                    sx={{
                                        width: 56, height: 56, borderRadius: '50%',
                                        bgcolor: 'rgba(255,255,255,0.22)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        mx: 'auto', mb: 1.5,
                                        border: '2px solid rgba(255,255,255,0.5)',
                                    }}
                                >
                                    <ArrowRightIcon sx={{ fontSize: 32 }} />
                                </Box>
                                <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.3 }}>
                                    {t('home.sections.seeAllReports')}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', mt: 0.5 }}>
                                    {t('home.sections.seeAllReportsSubtitle')}
                                </Typography>
                            </CardContent>
                        </Card>
                    </>
                )}
            </Box>
        </Box>
    );
};

export default RecentReportsCarousel;
