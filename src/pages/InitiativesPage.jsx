// InitiativesPage.jsx — wszystkie inicjatywy mieszkańców (/inicjatywy).
// Prawdziwe zgłoszenia z bazy + PEŁNA PANELE FILTRÓW (szukaj / status / kategoria
// / dzielnica / sortowanie). Status każdej karty wylicza WSPÓLNY HELPER
// getInitiativeState — dokładnie ten sam, co w szczegółach zgłoszenia,
// więc statusy są zawsze zsynchronizowane.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Chip, Container, Typography, Stack, Button, Card, CardContent,
    Skeleton, LinearProgress, TextField, MenuItem, InputAdornment, IconButton,
    Tooltip, Badge,
} from '@mui/material';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SearchIcon from '@mui/icons-material/Search';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import { communityService } from '../services/communityService';
import usePortalData from '../hooks/usePortalData';
import { useLanguage } from '../i18n/LanguageContext';
import { getInitiativeState, initiativeStateLabel } from '../utils/initiativeState';
import { complaintDistrict, WROCLAW_DISTRICTS } from '../utils/districts';
import ReportPhoto from '../components/Common/ReportPhoto';

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('pl-PL') : '—');

const InitiativesPage = () => {
    const navigate = useNavigate();
    const { initiativeComplaints, loading, communityIds } = usePortalData();
    const { t, tCategory } = useLanguage();
    const [voteCounts, setVoteCounts] = useState({});

    // ---- Filtry i sortowanie ----
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [districtFilter, setDistrictFilter] = useState('');
    const [sort, setSort] = useState('newest');

    // Liczby głosów dla zgłoszeń z trwającym głosowaniem (realne tallie z API).
    // Efekt uruchamia się tylko przy realnej zmianie listy (initiativeComplaints
    // jest memoizowany w usePortalData), a stan aktualizujemy wyłącznie gdy dane
    // się różnią — to razem eliminuje pętlę render→effect→fetch→setState.
    useEffect(() => {
        let cancelled = false;
        const votingIds = initiativeComplaints.filter((c) => c.isVoting).map((c) => c.id);
        if (votingIds.length === 0) {
            setVoteCounts((current) => (Object.keys(current).length === 0 ? current : {}));
            return undefined;
        }
        Promise.all(
            votingIds.map((id) =>
                communityService.getAssessment(id)
                    .then((a) => [id, a?.votes])
                    .catch(() => [id, null])),
        ).then((pairs) => {
            if (cancelled) return;
            const next = Object.fromEntries(pairs);
            setVoteCounts((current) => {
                const same = Object.keys(current).length === Object.keys(next).length
                    && Object.entries(next).every(([id, v]) => JSON.stringify(current[id]) === JSON.stringify(v));
                return same ? current : next;
            });
        });
        return () => { cancelled = true; };
    }, [initiativeComplaints]);

    // Stan inicjatywy dla każdej karty — TEN SAM HELPER co w szczegółach zgłoszenia
    const statesById = useMemo(() => {
        const map = {};
        initiativeComplaints.forEach((c) => {
            map[c.id] = getInitiativeState(c);
        });
        return map;
    }, [initiativeComplaints]);

    const districtsAvailable = useMemo(
        () => [...new Set(WROCLAW_DISTRICTS)].sort(),
        [],
    );

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        let items = initiativeComplaints.filter((c) => {
            if (categoryFilter && c.category !== categoryFilter) return false;
            if (districtFilter && complaintDistrict(c) !== districtFilter) return false;
            if (statusFilter) {
                const st = statesById[c.id];
                if (statusFilter === 'pending' && st.key !== 'PENDING_ADMIN_APPROVAL') return false;
                if (statusFilter === 'voting' && st.key !== 'VOTING_ACTIVE') return false;
                if (statusFilter === 'recruiting' && !['APPROVED_EVENT', 'APPROVED_EVENT_CONFIRMED'].includes(st.key)) return false;
                if (statusFilter === 'completed' && st.key !== 'COMPLETED') return false;
            }
            if (query) {
                const haystack = `${c.title ?? ''} ${c.description ?? ''} ${c.address?.street ?? ''} ${c.address?.displayName ?? ''}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
        items = [...items].sort((a, b) => {
            if (sort === 'votes') {
                const av = voteCounts[a.id]?.possible || 0;
                const bv = voteCounts[b.id]?.possible || 0;
                return bv - av;
            }
            if (sort === 'participants') return (b.participants || 0) - (a.participants || 0);
            if (sort === 'eventDate') {
                // Data akcji z propozycji inicjatywy (localStorage — wspólny helper)
                return getInitiativeState(a).key.localeCompare(getInitiativeState(b).key)
                    || (b.createdAt || '').localeCompare(a.createdAt || '');
            }
            // newest — głosowania w toku na górze, potem najnowsze
            if (a.isVoting !== b.isVoting) return a.isVoting ? -1 : 1;
            return (b.createdAt || '').localeCompare(a.createdAt || '');
        });
        return items;
    }, [initiativeComplaints, statesById, search, statusFilter, categoryFilter, districtFilter, sort, voteCounts]);

    const hasFilters = Boolean(search || statusFilter || categoryFilter || districtFilter || sort !== 'newest');
    const resetFilters = () => {
        setSearch('');
        setStatusFilter('');
        setCategoryFilter('');
        setDistrictFilter('');
        setSort('newest');
    };

    const votesOf = (item) => {
        const votes = voteCounts[item.id];
        if (!votes) return null;
        const total = (votes.possible || 0) + (votes.needsInstitution || 0) + (votes.noOpinion || 0);
        return { total, possible: votes.possible || 0, needsInstitution: votes.needsInstitution || 0 };
    };

    const statusOptions = [
        { value: 'pending', label: t('initiative.badges.pending'), color: '#B45309' },
        { value: 'voting', label: t('initiative.badges.voting'), color: '#0369A1' },
        { value: 'recruiting', label: t('initiative.badges.recruiting'), color: '#047857' },
        { value: 'completed', label: t('initiative.badges.completed'), color: '#2E7D32' },
    ];

    return (
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            <Typography component="h1" variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                {t('initiative.page.title')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                {t('initiative.page.subtitle')}
            </Typography>

            {/* Pasek legenda-kafelki */}
            <Stack direction="row" spacing={1} sx={{ mt: 2, mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Chip size="small" icon={<HowToVoteOutlinedIcon />} label={t('initiative.page.votingNow', { count: communityIds.voting.length })} sx={{ bgcolor: 'rgba(14, 165, 233, 0.1)', color: '#0369A1', fontWeight: 700 }} />
                <Chip size="small" label={t('initiative.page.qualifiedCount', { count: communityIds.qualified.length })} sx={{ bgcolor: 'rgba(245, 158, 11, 0.12)', color: '#B45309', fontWeight: 700 }} />
                <Chip size="small" icon={<GroupsOutlinedIcon />} label={t('initiative.page.activeCount', { count: communityIds.initiative.length })} sx={{ bgcolor: 'rgba(124, 58, 237, 0.1)', color: '#6D28D9', fontWeight: 700 }} />
            </Stack>

            {/* ===== Panel filtrów ===== */}
            <Card sx={{ mb: 3, borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Stack spacing={1.5}>
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                            <TextField
                                size="small"
                                placeholder={t('initiative.filters.search')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                fullWidth
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" sx={{ color: 'var(--text-secondary)' }} />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px' }}
                            />
                            <TextField
                                select
                                size="small"
                                label={t('initiative.filters.status')}
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 200 }}
                            >
                                <MenuItem value="">{t('initiative.filters.allStatuses')}</MenuItem>
                                {statusOptions.map((o) => (
                                    <MenuItem key={o.value} value={o.value}>
                                        <Box component="span" sx={{ color: o.color, fontWeight: 700 }}>●</Box>&nbsp;{o.label}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                size="small"
                                label={t('initiative.filters.category')}
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 190 }}
                            >
                                <MenuItem value="">{t('initiative.filters.allCategories')}</MenuItem>
                                {[...new Set(initiativeComplaints.map((c) => c.category))].map((cat) => (
                                    <MenuItem key={cat} value={cat}>{tCategory(cat)}</MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                size="small"
                                label={t('initiative.filters.district')}
                                value={districtFilter}
                                onChange={(e) => setDistrictFilter(e.target.value)}
                                sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 170 }}
                            >
                                <MenuItem value="">{t('initiative.filters.allDistricts')}</MenuItem>
                                {districtsAvailable.map((d) => (
                                    <MenuItem key={d} value={d}>{t(`districts.${d}`)}</MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                size="small"
                                label={t('initiative.filters.sort')}
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                                sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 180 }}
                            >
                                <MenuItem value="newest">{t('initiative.filters.sortNewest')}</MenuItem>
                                <MenuItem value="eventDate">{t('initiative.filters.sortEventDate')}</MenuItem>
                                <MenuItem value="votes">{t('initiative.filters.sortVotes')}</MenuItem>
                                <MenuItem value="participants">{t('initiative.filters.sortParticipants')}</MenuItem>
                            </TextField>
                        </Stack>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                                {t('common.found')}: <strong>{filtered.length}</strong>
                            </Typography>
                            {hasFilters && (
                                <Button
                                    size="small"
                                    startIcon={<FilterAltOffOutlinedIcon />}
                                    onClick={resetFilters}
                                    sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
                                >
                                    {t('common.clearFilters')}
                                </Button>
                            )}
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>

            {loading ? (
                <Stack spacing={2}>
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Card key={i} sx={{ borderRadius: 'var(--radius-card)' }}>
                            <CardContent>
                                <Skeleton width="35%" height={22} />
                                <Skeleton width="60%" height={26} />
                                <Skeleton width="100%" height={18} />
                                <Skeleton width="80%" height={18} />
                            </CardContent>
                        </Card>
                    ))}
                </Stack>
            ) : filtered.length === 0 ? (
                <Box sx={{
                    textAlign: 'center', py: 10,
                    bgcolor: 'var(--surface-white)', borderRadius: 'var(--radius-card)',
                    border: '1px dashed rgba(15, 23, 42, 0.12)',
                }}>
                    <SpaOutlinedIcon sx={{ fontSize: 40, color: 'var(--accent-turquoise)', mb: 1 }} />
                    <Typography fontWeight={700}>{hasFilters ? t('pages.reports.emptyTitle') : t('initiative.page.emptyTitle')}</Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, maxWidth: 440, mx: 'auto' }}>
                        {t('initiative.page.emptyText')}
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => (hasFilters ? resetFilters() : navigate('/zgloszenia'))}
                        endIcon={<ArrowForwardIcon />}
                        sx={{ mt: 2.5, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                    >
                        {hasFilters ? t('common.clearFilters') : t('initiative.page.seeReports')}
                    </Button>
                </Box>
            ) : (
                <Stack spacing={2}>
                    {filtered.map((item) => {
                        const votes = votesOf(item);
                        const share = votes && votes.total > 0 ? Math.round((votes.possible / votes.total) * 100) : null;
                        // ✅ JEDEN wspólny stan — identyczny jak w /zgloszenie/:id
                        const state = statesById[item.id];
                        const district = complaintDistrict(item);
                        return (
                            <Card
                                key={item.id}
                                onClick={() => navigate(`/zgloszenie/${item.id}`)}
                                sx={{
                                    cursor: 'pointer',
                                    borderRadius: 'var(--radius-xl)',
                                    border: '1px solid rgba(15, 23, 42, 0.06)',
                                    overflow: 'hidden',
                                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                    '&:hover': { transform: 'translateY(-3px)', boxShadow: 'var(--shadow-card-hover)' },
                                }}
                            >
                                {/* Zdjęcie zgłoszenia — realny załącznik lub tematyczna fotoplastyka */}
                                <ReportPhoto report={item} height={190} />
                                <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1.5, md: 3 }}>
                                        <Box sx={{ flex: '1 1 60%', minWidth: 0 }}>
                                            <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                                                {/* Bieżący stan inicjatywy — wspólny helper */}
                                                <Chip
                                                    size="small"
                                                    label={initiativeStateLabel(t, state, item.status)}
                                                    sx={{
                                                        bgcolor: `${state.color}14`,
                                                        color: state.color,
                                                        fontWeight: 800,
                                                        height: 24,
                                                        whiteSpace: 'nowrap',
                                                    }}
                                                />
                                                <Chip
                                                    label={tCategory(item.category)}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ height: 24, whiteSpace: 'nowrap' }}
                                                />
                                                {district && (
                                                    <Chip
                                                        size="small"
                                                        label={t(`districts.${district}`)}
                                                        variant="outlined"
                                                        sx={{ height: 24, whiteSpace: 'nowrap' }}
                                                    />
                                                )}
                                            </Stack>
                                            <Typography fontWeight={800} sx={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                                                {item.title}
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                sx={{ color: 'var(--text-secondary)', mt: 0.75, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                                            >
                                                {item.description || t('common.noDescription')}
                                            </Typography>
                                            <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 1.25, color: 'var(--text-secondary)', flexWrap: 'wrap', gap: 0.5 }}>
                                                <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
                                                    <LocationOnOutlinedIcon sx={{ fontSize: 15 }} />
                                                    <Typography variant="caption" noWrap sx={{ maxWidth: 340 }}>
                                                        {item.address?.street
                                                            ? `${item.address.street} ${item.address.houseNumber || ''}`.trim()
                                                            : (item.address?.displayName || t('common.noAddress'))}
                                                    </Typography>
                                                </Stack>
                                                {/* Dane zgłaszającego nie są częścią publicznego API (WF-04) */}
                                                <Typography variant="caption">{formatDate(item.createdAt)}</Typography>
                                            </Stack>
                                        </Box>

                                        <Box sx={{
                                            flex: '1 1 40%', minWidth: 0,
                                            bgcolor: 'var(--bg-secondary)',
                                            borderRadius: 'var(--radius-card)',
                                            p: 2,
                                            display: 'flex', flexDirection: 'column', gap: 1,
                                        }}>
                                            {item.isVoting && votes ? (
                                                <>
                                                    <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-navy)' }}>
                                                        {t('initiative.page.votingPanel')}
                                                    </Typography>
                                                    <Typography sx={{ fontWeight: 900, fontSize: '1.5rem', color: 'var(--accent-turquoise-hover)', lineHeight: 1 }}>
                                                        {votes.total}
                                                        <Box component="span" sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', ml: 0.75 }}>
                                                            {votes.total === 1 ? t('common.vote') : t('common.votes')}
                                                        </Box>
                                                    </Typography>
                                                    {share !== null && (
                                                        <>
                                                            <LinearProgress
                                                                variant="determinate"
                                                                value={share}
                                                                sx={{
                                                                    height: 8, borderRadius: 999,
                                                                    bgcolor: 'rgba(15, 23, 42, 0.08)',
                                                                    '& .MuiLinearProgress-bar': { bgcolor: 'var(--accent-turquoise)' },
                                                                }}
                                                            />
                                                            <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                                                                Za: {votes.possible} {t('initiative.page.forSelfResolution')} · dla instytucji: {votes.needsInstitution} {t('initiative.page.forInstitution')}
                                                            </Typography>
                                                        </>
                                                    )}
                                                </>
                                            ) : item.isVoting ? (
                                                <>
                                                    <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-navy)' }}>
                                                        {t('initiative.page.votingPanel')}
                                                    </Typography>
                                                    <Skeleton width="40%" height={30} />
                                                </>
                                            ) : (
                                                <>
                                                    <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-navy)' }}>
                                                        {t('initiative.page.statusPanel')}
                                                    </Typography>
                                                    <Chip
                                                        label={initiativeStateLabel(t, state, item.status)}
                                                        sx={{
                                                            bgcolor: state.color,
                                                            color: '#fff',
                                                            fontWeight: 700,
                                                            alignSelf: 'flex-start',
                                                        }}
                                                    />
                                                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                                                        {t('initiative.page.joinHint')}
                                                    </Typography>
                                                </>
                                            )}
                                            <Button
                                                size="small"
                                                variant="contained"
                                                onClick={(e) => { e.stopPropagation(); navigate(`/zgloszenie/${item.id}`); }}
                                                sx={{
                                                    mt: 'auto',
                                                    alignSelf: 'flex-start',
                                                    bgcolor: 'var(--accent-turquoise)',
                                                    fontWeight: 700,
                                                    whiteSpace: 'nowrap',
                                                    '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                                }}
                                            >
                                                {t('common.enterReport')}
                                            </Button>
                                        </Box>
                                    </Stack>
                                </CardContent>
                            </Card>
                        );
                    })}
                </Stack>
            )}
        </Container>
    );
};

export default InitiativesPage;
