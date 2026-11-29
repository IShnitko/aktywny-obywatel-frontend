// AllReportsPage.jsx — lista wszystkich zgłoszeń z filtrami (/zgloszenia).
// Dane prosto z API — żadnych fikcyjnych rekordów.
import { useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Box, Chip, Container, Typography, Stack, TextField, InputAdornment,
    MenuItem, Button, Card, CardContent, Skeleton, ToggleButtonGroup, ToggleButton, Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import { STATUS_COLORS } from '../config/mapConfig';
import { getCategoryIcon } from '../config/categoryIcons';
import UrgentBadge from '../components/Common/UrgentBadge';
import usePortalData from '../hooks/usePortalData';
import { useLanguage } from '../i18n/LanguageContext';
import ReportPhoto from '../components/Common/ReportPhoto';

const ALL_STATUSES = ['NEW', 'ROUTED', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'];

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('pl-PL') : '—');

const AllReportsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t, tCategory, tStatus } = useLanguage();
    const { complaints, categories, loading } = usePortalData();
    const [statusFilter, setStatusFilter] = useState('');
    // Kategoria może przyjść z karty na stronie głównej (location state)
    const [categoryFilter, setCategoryFilter] = useState(location.state?.categoryFilter || '');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('newest');
    const [visibleCount, setVisibleCount] = useState(12);
    // Siatka (kompaktowa, 2–3 kolumny) lub szeroka lista — rytm katalogu do wyboru
    const [view, setView] = useState('list');

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        const items = complaints.filter((r) => {
            if (statusFilter && r.status !== statusFilter) return false;
            if (categoryFilter && r.category !== categoryFilter) return false;
            if (query) {
                const haystack = `${r.title ?? ''} ${r.description ?? ''} ${r.address?.street ?? ''} ${r.address?.displayName ?? ''}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
        return items.sort((a, b) => {
            // Pilne zgłoszenia zawsze podnoszą się na szczyt listy
            const urgentDiff = (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0);
            if (urgentDiff !== 0) return urgentDiff;
            if (sort === 'popular') return (b.viewCount || 0) - (a.viewCount || 0);
            return (b.createdAt || '').localeCompare(a.createdAt || '');
        });
    }, [complaints, statusFilter, categoryFilter, search, sort]);

    const resetFilters = () => {
        setStatusFilter('');
        setCategoryFilter('');
        setSearch('');
        setSort('newest');
    };

    const addressLabel = (r) => r.address?.street
        ? `${r.address.street} ${r.address.houseNumber || ''}`.trim()
        : (r.address?.displayName || t('common.noAddress'));

    return (
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            <Typography component="h1" variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                {t('pages.reports.title')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, mb: 3 }}>
                {t('pages.reports.subtitle')}
            </Typography>

            {/* Filtry */}
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
                <TextField
                    size="small"
                    placeholder={t('pages.reports.searchPlaceholder')}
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
                    label={t('pages.reports.statusFilter')}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 170, whiteSpace: 'nowrap' }}
                >
                    <MenuItem value="">{t('pages.reports.allStatuses')}</MenuItem>
                    {ALL_STATUSES.map((s) => <MenuItem key={s} value={s}>{tStatus(s)}</MenuItem>)}
                </TextField>
                <TextField
                    select
                    size="small"
                    label={t('pages.reports.categoryFilter')}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 210, whiteSpace: 'nowrap' }}
                >
                    <MenuItem value="">{t('pages.reports.allCategories')}</MenuItem>
                    {categories.map((c) => <MenuItem key={c.id} value={c.id}>{tCategory(c.id)}</MenuItem>)}
                </TextField>
                <TextField
                    select
                    size="small"
                    label={t('pages.reports.sort')}
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    sx={{ bgcolor: 'var(--surface-white)', borderRadius: '12px', minWidth: 160, whiteSpace: 'nowrap' }}
                >
                    <MenuItem value="newest">{t('pages.reports.sortNewest')}</MenuItem>
                    <MenuItem value="popular">{t('pages.reports.sortPopular')}</MenuItem>
                </TextField>
            </Stack>

            {/* Licznik + przełącznik widoku + reset */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }} useFlexGap>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    Wyświetlono <strong>{Math.min(visibleCount, filtered.length)}</strong> z <strong>{filtered.length}</strong> {loading ? '…' : 'filtrów'} (wszystkich w bazie: <strong>{complaints.length}</strong>)
                </Typography>
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={view}
                        onChange={(_, v) => v && setView(v)}
                        aria-label={t('pages.reports.title')}
                        sx={{ '& .MuiToggleButton-root': { borderRadius: '10px !important', px: 1.25 } }}
                    >
                        <Tooltip title={t('pages.reports.viewGrid')}>
                            <ToggleButton value="grid" aria-label={t('pages.reports.viewGrid')}>
                                <GridViewOutlinedIcon fontSize="small" />
                            </ToggleButton>
                        </Tooltip>
                        <Tooltip title={t('pages.reports.viewList')}>
                            <ToggleButton value="list" aria-label={t('pages.reports.viewList')}>
                                <ViewListOutlinedIcon fontSize="small" />
                            </ToggleButton>
                        </Tooltip>
                    </ToggleButtonGroup>
                    {(statusFilter || categoryFilter || search || sort !== 'newest') && (
                        <Button size="small" startIcon={<FilterAltOffOutlinedIcon />} onClick={resetFilters} sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}>
                            {t('common.clearFilters')}
                        </Button>
                    )}
                </Stack>
            </Stack>

            {/* Lista zgłoszeń */}
            {loading ? (
                <Stack spacing={1.5}>
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Card key={i} sx={{ borderRadius: 'var(--radius-card)' }}>
                            <CardContent>
                                <Skeleton width="30%" height={22} />
                                <Skeleton width="70%" height={26} />
                                <Skeleton width="45%" height={18} />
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
                    <SearchOutlinedIcon sx={{ fontSize: 38, color: 'var(--text-secondary)', mb: 1 }} />
                    <Typography fontWeight={700}>{t('pages.reports.emptyTitle')}</Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                        {t('pages.reports.emptyText')}
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => navigate('/nowe-zgloszenie')}
                        sx={{ mt: 2, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                    >
                        {t('pages.reports.emptyCta')}
                    </Button>
                </Box>
            ) : (
                <>
                    {view === 'grid' ? (
                        /* Widok siatki — kompaktowe karty 2–3 kolumny, żywszy rytm katalogu */
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
                            gap: 2,
                        }}>
                            {filtered.slice(0, visibleCount).map((r, i) => (
                                <Card
                                    key={r.id}
                                    className="group ao-fade-up"
                                    style={{ '--ao-delay': `${Math.min(i, 8) * 40}ms` }}
                                    onClick={() => navigate(`/zgloszenie/${r.id}`)}
                                    sx={{
                                        cursor: 'pointer',
                                        borderRadius: 'var(--radius-card)',
                                        overflow: 'hidden',
                                        border: '1px solid rgba(15, 23, 42, 0.06)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        position: 'relative',
                                        transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                                        // Cienki akcent krawędzi w kolorze statusu zgłoszenia
                                        '&::before': {
                                            content: '""',
                                            position: 'absolute',
                                            left: 0, top: 0, bottom: 0,
                                            width: 4,
                                            bgcolor: STATUS_COLORS[r.status] || '#757575',
                                            zIndex: 1,
                                        },
                                        '&:hover': {
                                            transform: 'translateY(-3px)',
                                            boxShadow: 'var(--shadow-card-hover)',
                                            borderColor: 'rgba(20, 184, 166, 0.45)',
                                        },
                                    }}
                                >
                                    <ReportPhoto report={r} height={140} />
                                    <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
                                        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}>
                                            {(() => {
                                                const { Icon, color } = getCategoryIcon(r.category);
                                                return (
                                                    <Box sx={{
                                                        width: 26, height: 26, borderRadius: '8px', flexShrink: 0,
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        bgcolor: `${color}1A`, color,
                                                    }}>
                                                        <Icon size={15} strokeWidth={2.1} />
                                                    </Box>
                                                );
                                            })()}
                                            <Chip
                                                label={tStatus(r.status)}
                                                size="small"
                                                sx={{
                                                    bgcolor: `${STATUS_COLORS[r.status] || '#757575'}1A`,
                                                    color: STATUS_COLORS[r.status] || '#757575',
                                                    fontWeight: 700,
                                                    height: 21,
                                                    whiteSpace: 'nowrap',
                                                }}
                                            />
                                            {r.urgent && <UrgentBadge votes={r.urgentVotes} />}
                                        </Stack>
                                        <Typography
                                            fontWeight={700}
                                            sx={{
                                                color: 'var(--text-primary)',
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                                minHeight: 44,
                                            }}
                                        >
                                            {r.title}
                                        </Typography>
                                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 'auto', pt: 1, color: 'var(--text-secondary)', flexWrap: 'wrap', rowGap: 0.5 }}>
                                            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
                                                <LocationOnOutlinedIcon sx={{ fontSize: 14 }} />
                                                <Typography variant="caption" noWrap sx={{ maxWidth: 150 }}>
                                                    {addressLabel(r)}
                                                </Typography>
                                            </Stack>
                                            <Typography variant="caption">{formatDate(r.createdAt)}</Typography>
                                            <Stack direction="row" alignItems="center" spacing={0.25}>
                                                <VisibilityOutlinedIcon sx={{ fontSize: 14 }} />
                                                <Typography variant="caption">{r.viewCount || 0}</Typography>
                                            </Stack>
                                        </Stack>
                                    </CardContent>
                                </Card>
                            ))}
                        </Box>
                    ) : (
                        /* Widok listy — szerokie karty z podglądem opisu */
                        <Stack spacing={1.5}>
                            {filtered.slice(0, visibleCount).map((r, i) => (
                                <Card
                                    key={r.id}
                                    className="group ao-fade-up"
                                    style={{ '--ao-delay': `${Math.min(i, 8) * 40}ms` }}
                                    onClick={() => navigate(`/zgloszenie/${r.id}`)}
                                    sx={{
                                        cursor: 'pointer',
                                        borderRadius: 'var(--radius-card)',
                                        overflow: 'hidden',
                                        border: '1px solid rgba(15, 23, 42, 0.06)',
                                        position: 'relative',
                                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                        // Cienki akcent krawędzi w kolorze statusu zgłoszenia
                                        '&::before': {
                                            content: '""',
                                            position: 'absolute',
                                            left: 0, top: 0, bottom: 0,
                                            width: 4,
                                            bgcolor: STATUS_COLORS[r.status] || '#757575',
                                            zIndex: 1,
                                        },
                                        '&:hover': {
                                            transform: 'translateY(-2px)',
                                            boxShadow: 'var(--shadow-card-hover)',
                                        },
                                    }}
                                >
                                    {/* Zdjęcie zgłoszenia — załącznik z bazy lub tematyczna fotoplastyka */}
                                    <ReportPhoto report={r} height={170} />
                                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 2 }} alignItems={{ sm: 'flex-start' }}>
                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75, flexWrap: 'wrap', rowGap: 0.5 }} useFlexGap>
                                                    {(() => {
                                                        const { Icon, color } = getCategoryIcon(r.category);
                                                        return (
                                                            <Box sx={{
                                                                width: 30, height: 30, borderRadius: '9px', flexShrink: 0,
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                bgcolor: `${color}1A`, color,
                                                            }}>
                                                                <Icon size={17} strokeWidth={2.1} />
                                                            </Box>
                                                        );
                                                    })()}
                                                    <Chip
                                                        label={tStatus(r.status)}
                                                        size="small"
                                                        sx={{
                                                            bgcolor: `${STATUS_COLORS[r.status] || '#757575'}1A`,
                                                            color: STATUS_COLORS[r.status] || '#757575',
                                                            fontWeight: 700,
                                                            height: 22,
                                                            whiteSpace: 'nowrap',
                                                        }}
                                                    />
                                                    <Chip
                                                        label={tCategory(r.category)}
                                                        size="small"
                                                        variant="outlined"
                                                        sx={{ height: 22, whiteSpace: 'nowrap' }}
                                                    />
                                                    {r.urgent && <UrgentBadge votes={r.urgentVotes} />}
                                                </Stack>
                                                <Typography fontWeight={700} sx={{ color: 'var(--text-primary)' }}>
                                                    {r.title}
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{ color: 'var(--text-secondary)', mt: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                                                >
                                                    {r.description || t('common.noDescription')}
                                                </Typography>
                                                <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 1, color: 'var(--text-secondary)', flexWrap: 'wrap', rowGap: 0.5 }} useFlexGap>
                                                    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
                                                        <LocationOnOutlinedIcon sx={{ fontSize: 15 }} />
                                                        <Typography variant="caption" noWrap sx={{ maxWidth: 320 }}>
                                                            {addressLabel(r)}
                                                        </Typography>
                                                    </Stack>
                                                    <Typography variant="caption">{formatDate(r.createdAt)}</Typography>
                                                    <Stack direction="row" alignItems="center" spacing={0.25}>
                                                        <VisibilityOutlinedIcon sx={{ fontSize: 15 }} />
                                                        <Typography variant="caption">{r.viewCount || 0}</Typography>
                                                    </Stack>
                                                </Stack>
                                            </Box>
                                        </Stack>
                                    </CardContent>
                                </Card>
                            ))}
                        </Stack>
                    )}
                    {visibleCount < filtered.length && (
                        <Box sx={{ textAlign: 'center', mt: 3 }}>
                            <Button
                                variant="outlined"
                                onClick={() => setVisibleCount((c) => c + 12)}
                                sx={{ borderColor: 'var(--accent-turquoise)', color: 'var(--accent-turquoise-hover)', fontWeight: 700, px: 4 }}
                            >
                                Pokaż więcej ({filtered.length - visibleCount})
                            </Button>
                        </Box>
                    )}
                </>
            )}
        </Container>
    );
};

export default AllReportsPage;
