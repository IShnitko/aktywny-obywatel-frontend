import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, IconButton, Stack, Chip, Skeleton, Card, CardContent } from '@mui/material';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import SectionHeading from '../SectionHeading';
import { communityService } from '../../../services/communityService';
import usePortalData from '../../../hooks/usePortalData';
import { useLanguage } from '../../../i18n/LanguageContext';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import { getInitiativeState, initiativeStateLabel } from '../../../utils/initiativeState';
import ReportPhoto from '../../Common/ReportPhoto';

const DRAG_THRESHOLD_PX = 5;

// Sekcja 4: realne inicjatywy mieszkańców do oceny — zgłoszenia z trwającym
// głosowaniem konsultacji, zakwalifikowane oraz z aktywną inicjatywą.
const IdeaVotingSection = () => {
    const navigate = useNavigate();
    const { t, tCategory } = useLanguage();
    const { initiativeComplaints, loading } = usePortalData();
    const [assessments, setAssessments] = useState({});
    const sliderRef = useRef(null);
    const dragState = useRef({ isDown: false, startX: 0, startScrollLeft: 0, moved: false });
    const [dragging, setDragging] = useState(false);

    // Realne tallie głosowań i terminy zamknięcia konsultacji (WF-39).
    // Aktualizujemy stan tylko przy faktycznej zmianie danych — brak pętli
    // render→effect→fetch→setState (initiativeComplaints memoizowane).
    useEffect(() => {
        let cancelled = false;
        const voting = initiativeComplaints.filter((c) => c.isVoting);
        if (voting.length === 0) {
            setAssessments((current) => (Object.keys(current).length === 0 ? current : {}));
            return undefined;
        }
        Promise.all(
            voting.map((c) =>
                communityService.getAssessment(c.id)
                    .then((a) => [c.id, a])
                    .catch(() => [c.id, null])),
        ).then((pairs) => {
            if (cancelled) return;
            const next = Object.fromEntries(pairs);
            setAssessments((current) => {
                const same = Object.keys(current).length === Object.keys(next).length
                    && Object.entries(next).every(([id, v]) => JSON.stringify(current[id]) === JSON.stringify(v));
                return same ? current : next;
            });
        });
        return () => { cancelled = true; };
    }, [initiativeComplaints]);

    const scrollBy = (dir) => {
        sliderRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
    };

    // Drag-to-scroll (myszka) — jak w karuzeli zgłoszeń; klik działa poniżej progu
    const onDragStart = (e) => {
        if (e.button !== 0 || !sliderRef.current) return;
        dragState.current = { isDown: true, startX: e.pageX, startScrollLeft: sliderRef.current.scrollLeft, moved: false };
    };
    const onDragMove = (e) => {
        const state = dragState.current;
        const node = sliderRef.current;
        if (!state.isDown || !node) return;
        const delta = e.pageX - state.startX;
        if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD_PX) {
            state.moved = true;
            setDragging(true);
        }
        if (state.moved) node.scrollLeft = state.startScrollLeft - delta;
    };
    const endDrag = () => {
        dragState.current.isDown = false;
        setDragging(false);
    };
    const suppressClickAfterDrag = (e) => {
        if (dragState.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragState.current.moved = false;
        }
    };

    const daysLeftOf = (item) => {
        const closesAt = assessments[item.id]?.closesAt;
        if (!closesAt) return null;
        const days = Math.ceil((new Date(closesAt) - new Date()) / 86400000);
        return days > 0 ? days : 0;
    };

    const votesOf = (item) => {
        const votes = assessments[item.id]?.votes;
        if (!votes) return null;
        return (votes.possible || 0) + (votes.needsInstitution || 0) + (votes.noOpinion || 0);
    };

    // Głosowania w toku na początku, potem pozostałe; ograniczamy do 9 kart
    const items = useMemo(() => {
        const sorted = [...initiativeComplaints].sort((a, b) => {
            if (a.isVoting !== b.isVoting) return a.isVoting ? -1 : 1;
            return (b.createdAt || '').localeCompare(a.createdAt || '');
        });
        return sorted.slice(0, 9);
    }, [initiativeComplaints]);

    const addressLabel = (r) => r.address?.street
        ? `${r.address.street} ${r.address.houseNumber || ''}`.trim()
        : (r.address?.displayName || t('common.noAddress'));

    return (
        <Box
            component="section"
            id="ocena-pomyslow"
            className="ao-section-decor"
            sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 }, py: { xs: 10, md: 14 } }}
        >
            <SectionHeading
                eyebrow={t('home.sections.ideasEyebrow')}
                title={t('home.sections.ideasTitle')}
                description={t('initiative.page.subtitle')}
                action={(
                    <Stack direction="row" spacing={1} alignItems="center">
                        <IconButton
                            onClick={() => scrollBy(-1)}
                            aria-label="Poprzednie inicjatywy"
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
                            onClick={() => scrollBy(1)}
                            aria-label="Następne inicjatywy"
                            sx={{
                                bgcolor: '#FFFFFF',
                                border: '1px solid rgba(15, 23, 42, 0.1)',
                                boxShadow: 'var(--shadow-card)',
                                '&:hover': { color: 'var(--accent-turquoise-hover)' },
                            }}
                        >
                            <ChevronRightIcon />
                        </IconButton>
                        <Button
                            variant="contained"
                            onClick={() => navigate('/inicjatywy')}
                            sx={{
                                bgcolor: 'var(--navy-deep)',
                                color: '#fff',
                                fontWeight: 700,
                                px: 3,
                                whiteSpace: 'nowrap',
                                '&:hover': { bgcolor: '#1E293B' },
                            }}
                        >
                            {t('common.seeAll')}
                        </Button>
                    </Stack>
                )}
            />

            {/* Kontener z zapasem pionowym, aby hover-cień kart nie był obcinany */}
            <Box
                ref={sliderRef}
                onMouseDown={onDragStart}
                onMouseMove={onDragMove}
                onMouseUp={endDrag}
                onMouseLeave={endDrag}
                sx={{
                    display: 'flex',
                    gap: 2.5,
                    overflowX: 'auto',
                    scrollSnapType: 'x proximity',
                    cursor: dragging ? 'grabbing' : 'grab',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    py: 3,
                    px: 1.5,
                    my: -3,
                    '&::-webkit-scrollbar': { height: 6 },
                    '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(20, 184, 166, 0.4)', borderRadius: 999 },
                }}
            >
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} sx={{
                            flex: '0 0 auto', width: { xs: 290, sm: 340 },
                            borderRadius: 'var(--radius-xl)', scrollSnapAlign: 'start',
                        }}>
                            <CardContent sx={{ p: 2.5 }}>
                                <Skeleton width="55%" height={20} />
                                <Skeleton variant="rounded" width="100%" height={110} sx={{ mt: 1.5, borderRadius: 'var(--radius-card)' }} />
                                <Skeleton width="85%" height={24} sx={{ mt: 2 }} />
                                <Skeleton width="95%" height={16} />
                                <Skeleton width="70%" height={16} />
                            </CardContent>
                        </Card>
                    ))
                ) : items.length === 0 ? (
                    // Pusty stan — gdy w bazie nie ma jeszcze żadnych inicjatyw
                    <Box sx={{
                        width: '100%', textAlign: 'center', py: 7, px: 2,
                        bgcolor: 'var(--surface-white)', borderRadius: 'var(--radius-xl)',
                        border: '1px dashed rgba(15, 23, 42, 0.12)',
                    }}>
                        <SpaOutlinedIcon sx={{ fontSize: 40, color: 'var(--accent-turquoise)', mb: 1 }} />
                        <Typography fontWeight={800}>{t('initiative.page.emptyTitle')}</Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, maxWidth: 480, mx: 'auto' }}>
                            Gdy mieszkańcy w konsultacji zdecydują, że poradzą sobie sami, zgłoszenie pojawi się tutaj.
                            Zajrzyj do listy zgłoszeń i oddaj swój głos.
                        </Typography>
                        <Button
                            variant="contained"
                            onClick={() => navigate('/zgloszenia')}
                            sx={{ mt: 2, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                        >
                            {t('initiative.page.seeReports')}
                        </Button>
                    </Box>
                ) : (
                    items.map((item) => {
                        const daysLeft = daysLeftOf(item);
                        const votes = votesOf(item);
                        return (
                            <Card
                                key={item.id}
                                className="group"
                                onClick={(e) => {
                                    suppressClickAfterDrag(e);
                                    navigate(`/zgloszenie/${item.id}`);
                                }}
                                sx={{
                                    flex: '0 0 auto',
                                    width: { xs: 290, sm: 340 },
                                    scrollSnapAlign: 'start',
                                    pointerEvents: dragging ? 'none' : 'auto',
                                    cursor: 'pointer',
                                    borderRadius: 'var(--radius-xl)',
                                    border: '1px solid rgba(15, 23, 42, 0.06)',
                                    overflow: 'hidden',
                                    '&:hover': { boxShadow: 'var(--shadow-card-hover)', transform: 'translateY(-4px)', transition: 'all 0.2s ease' },
                                }}
                            >
                                {/* Zdjęcie zgłoszenia — załącznik z bazy lub tematyczna fotoplastyka */}
                                <ReportPhoto report={item} height={150} />
                                <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
                                    {/* Kategoria + timer głosowania (realne closesAt) */}
                                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                                        <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                            {tCategory(item.category)}
                                        </Typography>
                                        {item.isVoting && daysLeft !== null && (
                                            <Chip
                                                icon={<HourglassBottomOutlinedIcon sx={{ fontSize: 14 }} />}
                                                label={t('initiative.daysLeft', { count: daysLeft })}
                                                size="small"
                                                sx={{
                                                    bgcolor: 'rgba(245, 158, 11, 0.12)',
                                                    color: '#B45309',
                                                    fontWeight: 700,
                                                    fontSize: '0.7rem',
                                                    height: 24,
                                                    whiteSpace: 'nowrap',
                                                    '& .MuiChip-icon': { color: '#B45309' },
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    {/* Pasek stanu inicjatywy — WSPÓLNY helper (synchronizacja z /zgloszenie/:id) */}
                                    {(() => {
                                        const state = getInitiativeState(item);
                                        return (
                                            <Stack direction="row" spacing={0.5} sx={{ mb: 1.25, flexWrap: 'wrap', gap: 0.5 }}>
                                                <Chip
                                                    size="small"
                                                    icon={state.isInitiative ? <GroupsOutlinedIcon sx={{ fontSize: 14 }} /> : null}
                                                    label={initiativeStateLabel(t, state, item.status)}
                                                    sx={{
                                                        bgcolor: `${state.color}14`,
                                                        color: state.color,
                                                        fontWeight: 800,
                                                        height: 22,
                                                        '& .MuiChip-icon': { color: state.color },
                                                    }}
                                                />
                                            </Stack>
                                        );
                                    })()}

                                    <Typography sx={{
                                        fontWeight: 800,
                                        color: 'var(--text-primary)',
                                        fontSize: '1.02rem',
                                        lineHeight: 1.3,
                                        mb: 1,
                                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                    }}>
                                        {item.title}
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: 'var(--text-secondary)', mb: 1, flexGrow: 1,
                                            display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                        }}
                                    >
                                        {item.description || t('common.noDescription')}
                                    </Typography>
                                    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'var(--text-secondary)', mb: 2 }}>
                                        <LocationOnOutlinedIcon sx={{ fontSize: 14 }} />
                                        <Typography variant="caption" noWrap>{addressLabel(item)}</Typography>
                                    </Stack>

                                    {/* Realne głosy z konsultacji + CTA */}
                                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                                        <Typography sx={{
                                            fontWeight: 800,
                                            color: 'var(--text-navy)',
                                            fontSize: '1rem',
                                            fontVariantNumeric: 'tabular-nums',
                                            whiteSpace: 'nowrap',
                                        }}>
                                            {votes !== null
                                                ? `${votes.toLocaleString('pl-PL')} ${t('common.votes')}`
                                                : item.isVoting ? t('common.loading') : t('common.enterReport')}
                                        </Typography>
                                        <Button
                                            size="small"
                                            variant={item.isVoting ? 'contained' : 'outlined'}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/zgloszenie/${item.id}`);
                                            }}
                                            sx={{
                                                bgcolor: item.isVoting ? 'var(--accent-turquoise)' : 'transparent',
                                                borderColor: 'var(--accent-turquoise)',
                                                color: item.isVoting ? '#fff' : 'var(--accent-turquoise-hover)',
                                                fontWeight: 700,
                                                whiteSpace: 'nowrap',
                                                '&:hover': { bgcolor: item.isVoting ? 'var(--accent-turquoise-hover)' : 'rgba(20, 184, 166, 0.08)' },
                                            }}
                                        >
                                            {item.isVoting ? t('common.send') : t('common.enterReport')}
                                        </Button>
                                    </Stack>
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </Box>
        </Box>
    );
};

export default IdeaVotingSection;
