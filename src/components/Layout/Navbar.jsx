import { useState, useEffect } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
    AppBar, Toolbar, Typography, Button, IconButton,
    Box, Menu, MenuItem, Avatar, Chip, Divider,
    useMediaQuery, useTheme, Drawer, List, ListItem,
    ListItemButton, ListItemText, ListItemIcon,
    Container, Stack, Badge, Tooltip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import MapIcon from '@mui/icons-material/Map';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import LocationCityOutlinedIcon from '@mui/icons-material/LocationCityOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import AddIcon from '@mui/icons-material/Add';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import RedeemOutlinedIcon from '@mui/icons-material/RedeemOutlined';
import CoinsIcon from '@mui/icons-material/PaidOutlined';
import SirenIcon from '@mui/icons-material/NotificationImportantOutlined';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { gamificationService } from '../../services/gamificationService';
import CityLogo from '../Common/CityLogo';
import LanguageSwitcher from '../Common/LanguageSwitcher';
import AccessibilityPanel from '../Common/AccessibilityPanel';
import DemoRoleSwitcher from '../Auth/DemoRoleSwitcher';
import SearchDialog from './SearchDialog';
import toast from 'react-hot-toast';

// Balance of points in the header (updates after login/logout)
const PointsBadge = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const [balance, setBalance] = useState(null);

    useEffect(() => {
        if (!user) { setBalance(null); return undefined; }
        let mounted = true;
        gamificationService.getBalance()
            .then((data) => { if (mounted) setBalance(data?.balance ?? null); })
            .catch(() => {});
        return () => { mounted = false; };
    }, [user]);

    // Konto urzędu/administratora nie widzi genvi gamifikacji mieszkańca
    if (!user || balance == null || user.role === 'admin' || user.role === 'moderator') return null;
    return (
        <Tooltip title={t('nav.pointsTooltip')}>
            <Button
                component={RouterLink}
                to="/nagrody"
                size="small"
                startIcon={<CoinsIcon sx={{ fontSize: 17 }} />}
                sx={{
                    bgcolor: 'var(--accent-soft)',
                    color: 'var(--accent-turquoise-hover)',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    textTransform: 'none',
                    whiteSpace: 'nowrap',
                    borderRadius: '10px',
                    px: 1.25,
                    minWidth: 0,
                    '&:hover': { bgcolor: 'rgba(20, 184, 166, 0.2)' },
                }}
            >
                {balance} {t('common.points')}
            </Button>
        </Tooltip>
    );
};

// ============================================================================
// Logo portalu — nowy wektorowy znak miasta (wspólny dla headera i menu)
// ============================================================================
const Logo = ({ onClick }) => (
    <Box
        component={RouterLink}
        to="/"
        onClick={onClick}
        sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            textDecoration: 'none',
            color: 'inherit',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            mr: 1.25,
        }}
    >
        <CityLogo size={40} />
    </Box>
);

// ============================================================================
// Menu powiadomień — odpowiedzi na wiadomości użytkownika w dyskusjach
// ============================================================================
const NotificationsMenu = () => {
    const [anchorEl, setAnchorEl] = useState(null);
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

    const formatTime = (iso) => {
        const d = new Date(iso);
        const diffMin = Math.floor((Date.now() - d) / 60000);
        if (diffMin < 1) return t('nav.now');
        if (diffMin < 60) return t('nav.minutesAgo', { count: diffMin });
        if (diffMin < 60 * 24) return t('nav.hoursAgo', { count: Math.floor(diffMin / 60) });
        return d.toLocaleDateString('pl-PL');
    };

    const openNotification = (notification) => {
        markRead(notification.id);
        setAnchorEl(null);
        // Deep-link: strona zgłoszenia + scroll do dyskusji i podświetlenie wiadomości
        navigate(`/zgloszenie/${notification.complaintId}#wiadomosc-${notification.messageId}`);
    };

    return (
        <>
            <Tooltip title={t('nav.notifications')}>
                <IconButton
                    onClick={(e) => setAnchorEl(e.currentTarget)}
                    size="small"
                    sx={{
                        color: 'var(--text-primary)',
                        bgcolor: 'var(--bg-primary)',
                        '&:hover': { bgcolor: 'var(--bg-secondary)' },
                    }}
                >
                    <Badge
                        badgeContent={unreadCount}
                        color="error"
                        sx={{
                            '& .MuiBadge-badge': {
                                fontWeight: 800,
                                fontSize: '0.62rem',
                                minWidth: 16,
                                height: 16,
                                boxShadow: '0 0 0 2px #fff',
                            },
                        }}
                    >
                        <NotificationsNoneOutlinedIcon fontSize="small" />
                    </Badge>
                </IconButton>
            </Tooltip>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                slotProps={{ paper: { sx: { width: 380, maxHeight: 460, borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.08)', boxShadow: 'var(--shadow-card-hover)' } } }}
            >
                <Box sx={{ px: 2, pt: 1.5, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Typography sx={{ fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                        {t('nav.notifications')}
                        {unreadCount > 0 && (
                            <Box component="span" sx={{ ml: 1, color: 'var(--accent-turquoise-hover)', fontSize: '0.8rem' }}>
                                ({unreadCount} {t('nav.unreadSuffix')})
                            </Box>
                        )}
                    </Typography>
                    {unreadCount > 0 && (
                        <Button
                            size="small"
                            onClick={markAllRead}
                            sx={{ textTransform: 'none', whiteSpace: 'nowrap', fontWeight: 700, fontSize: '0.72rem' }}
                        >
                            {t('nav.markAllRead')}
                        </Button>
                    )}
                </Box>
                <Divider />
                {notifications.filter((n) => n.type === 'moderation').length > 0 && (
                    <Box sx={{ px: 2, pt: 1, pb: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: '#DC2626' }}>
                            MODERACJA
                        </Typography>
                    </Box>
                )}
                {notifications.length === 0 ? (
                    <Box sx={{ px: 2, py: 2.5, textAlign: 'center' }}>
                        <NotificationsNoneOutlinedIcon sx={{ fontSize: 34, color: '#94A3B8', mb: 1 }} />
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                            {t('nav.notificationsEmpty')}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mt: 0.5 }}>
                            {t('nav.notificationsHint')}
                        </Typography>
                    </Box>
                ) : (
                    <Box sx={{ overflowY: 'auto' }}>
                        {notifications.map((n) => (
                            <MenuItem
                                key={n.id}
                                disableRipple
                                onClick={() => {
                                    markRead(n.id);
                                    setAnchorEl(null);
                                    if (n.type === 'moderation') {
                                        navigate('/admin?tab=moderation');
                                    } else {
                                        navigate(`/zgloszenie/${n.complaintId}#wiadomosc-${n.messageId}`);
                                    }
                                }}
                                sx={{
                                    py: 1.25,
                                    alignItems: 'flex-start',
                                    gap: 1.25,
                                    whiteSpace: 'normal',
                                    bgcolor: n.read ? 'transparent' : (n.type === 'moderation' ? 'rgba(239, 68, 68, 0.06)' : 'rgba(20, 184, 166, 0.06)'),
                                    '&:hover': { bgcolor: n.read ? 'var(--bg-secondary)' : (n.type === 'moderation' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(20, 184, 166, 0.12)') },
                                }}
                            >
                                {/* Ikona — shrink-0 */}
                                <Box sx={{
                                    width: 32, height: 32, borderRadius: '10px', flexShrink: 0, mt: 0.25,
                                    bgcolor: n.type === 'moderation' ? 'rgba(239, 68, 68, 0.12)' : 'var(--accent-soft)',
                                    color: n.type === 'moderation' ? '#DC2626' : 'var(--accent-turquoise-hover)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}>
                                    {n.type === 'moderation'
                                        ? <SirenIcon sx={{ fontSize: 18 }} />
                                        : <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 17 }} />}
                                </Box>
                                {/* Tekst — flex-1 min-w-0 (przenosi się, nie nakłada) */}
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    {/* Rząd 1: tytuł (truncate) + czas (shrink-0) */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                        <Typography variant="body2" sx={{
                                            fontWeight: n.read ? 600 : 800,
                                            color: 'var(--text-primary)',
                                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                        }}>
                                            {n.type === 'moderation'
                                                ? `Zgłoszono naruszenie${Number(n.complaintId) > 0 ? ` — zgłoszenie #${n.complaintId}` : ''}`
                                                : `Odpowiedź: ${n.authorName}${n.complaintTitle ? ` — ${n.complaintTitle}` : ` (#${n.complaintId})`}`}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'var(--text-secondary)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                                            {formatTime(n.createdAt)}
                                        </Typography>
                                    </Box>
                                    {/* Rząd 2: opis — łamie się, max 2 linie */}
                                    <Typography variant="caption" sx={{
                                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden', mt: 0.4, lineHeight: 1.5,
                                        color: 'var(--text-secondary)',
                                    }}>
                                        {n.type === 'moderation'
                                            ? `Powód: ${n.preview || '—'}${n.reportCount > 1 ? ` · ${n.reportCount}× zgłoszone` : ''}`
                                            : (n.preview || t('nav.notificationsHint'))}
                                    </Typography>
                                    {!n.read && (
                                        <Box component="span" sx={{
                                            display: 'inline-block', mt: 0.5, px: 0.75, borderRadius: 999,
                                            fontSize: '0.58rem', fontWeight: 800, letterSpacing: '0.06em',
                                            bgcolor: n.type === 'moderation' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(20, 184, 166, 0.14)',
                                            color: n.type === 'moderation' ? '#DC2626' : 'var(--accent-turquoise-hover)',
                                        }}>
                                            {t('nav.unreadSuffix').toUpperCase()}
                                        </Box>
                                    )}
                                </Box>
                            </MenuItem>
                        ))}
                    </Box>
                )}
            </Menu>
        </>
    );
};

// ============================================================================
// Główny komponent Navbar — jeden globalny pasek na wszystkich stronach
// ============================================================================
const Navbar = () => {
    const { user, logout } = useAuth();
    const { t } = useLanguage();
    const { pendingReports } = useNotifications();
    const navigate = useNavigate();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
    // Kompaktowe etykiety administracyjne poniżej xl — 6 linków nie mieści się w pełnym brzmieniu
    const isCompactNav = useMediaQuery(theme.breakpoints.down('xl'));

    const [anchorEl, setAnchorEl] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);

    const handleMenuOpen = (e) => setAnchorEl(e.currentTarget);
    const handleMenuClose = () => setAnchorEl(null);

    const handleLogout = () => {
        handleMenuClose();
        logout();
        toast.success(t('nav.menuAccount.logout'));
        navigate('/');
    };

    const isModerator = user?.role === 'admin' || user?.role === 'moderator';

    const navLinkSx = {
        color: 'var(--text-primary)',
        textTransform: 'none',
        fontWeight: 600,
        fontSize: '0.875rem',
        whiteSpace: 'nowrap',
        minWidth: 0,
        flexShrink: 1,
        overflow: 'hidden',
        px: 1.5,
        gap: 0.5,
        // tekst кнопki всегда обрезается многоточием, а не наезжает на соседей
        '& .MuiButton-label, & > span': {
            minWidth: 0,
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            display: 'inline-flex',
            alignItems: 'center',
        },
        '& .MuiButton-startIcon': { mr: 0.5, flexShrink: 0, '& svg': { fontSize: 19 } },
        '& .MuiBadge-root': { flexShrink: 0 },
        '&:hover': { color: 'var(--accent-turquoise-hover)', bgcolor: 'rgba(20, 184, 166, 0.08)' },
    };

    // Liczba zadań moderacyjnych: alerty + propozycje kategorii
    const pendingCategorySuggestions = (() => {
        try {
            const raw = localStorage.getItem('ao_category_suggestions');
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list)
                ? list.filter((p) => p.status === 'pending' || p.status === 'PENDING_APPROVAL').length
                : 0;
        } catch { return 0; }
    })();
    const moderationBadge = pendingReports + pendingCategorySuggestions;

    // Główna nawigacja desktopowa. Dla ADMIN: sekcja administracyjna z bezpośrednim
    // wejściem do Strefy Urzędnika (1 klik, symulator instytucji S7).
    const navLinks = isModerator ? [
        { label: t('nav.navShort.problems'), to: '/zgloszenia', icon: <HomeOutlinedIcon /> },
        { label: t('nav.navShort.initiatives'), to: '/inicjatywy', icon: <ForumOutlinedIcon /> },
        { label: t('nav.navShort.map'), to: '/mapa', icon: <MapIcon /> },
        { label: t('nav.navShort.statistics'), to: '/statystyki', icon: <BarChartOutlinedIcon /> },
        { label: isCompactNav ? 'Panel' : 'Panel Administracyjny', to: '/admin', icon: <ShieldOutlinedIcon />, badge: moderationBadge },
        { label: isCompactNav ? t('nav.strefaShort') : t('nav.strefaButton'), to: '/strefa-urzednika', icon: <LocationCityOutlinedIcon /> },
    ] : [
        { label: t('nav.navShort.problems'), to: '/zgloszenia', icon: <HomeOutlinedIcon /> },
        { label: t('nav.navShort.initiatives'), to: '/inicjatywy', icon: <ForumOutlinedIcon /> },
        { label: t('nav.navShort.map'), to: '/mapa', icon: <MapIcon /> },
        { label: t('nav.navShort.statistics'), to: '/statystyki', icon: <BarChartOutlinedIcon /> },
        { label: t('nav.navShort.rewards'), to: '/nagrody', icon: <RedeemOutlinedIcon /> },
        ...(user ? [{ label: t('nav.navShort.myReports'), to: '/moje-zgloszenia', icon: <DashboardIcon /> }] : []),
    ];

    const drawerPortalLinks = [
        { label: t('nav.home'), to: '/', icon: <HomeOutlinedIcon /> },
        { label: t('nav.allProblems'), to: '/zgloszenia', icon: <ReportProblemIcon /> },
        { label: t('nav.allInitiatives'), to: '/inicjatywy', icon: <ForumOutlinedIcon /> },
        { label: t('nav.map'), to: '/mapa', icon: <MapIcon /> },
        { label: t('nav.statsAndResults'), to: '/statystyki', icon: <BarChartOutlinedIcon /> },
        // Konto urzędu/administratora nie widzi sklepu nagród mieszkańca
        ...(isModerator ? [] : [{ label: t('nav.pointsAndRewards'), to: '/nagrody', icon: <RedeemOutlinedIcon /> }]),
        { label: t('footer.links.faq'), to: '/faq', icon: <HelpOutlineOutlinedIcon /> },
    ];

    const drawerAccountLinks = [
        ...(user ? [{ label: t('nav.menuAccount.myReports'), to: '/moje-zgloszenia', icon: <DashboardIcon /> }] : []),
        ...(user ? [{ label: t('nav.menuAccount.myInitiatives'), to: '/moje-inicjatywy', icon: <ForumOutlinedIcon /> }] : []),
        ...(user ? [{ label: t('nav.menuAccount.myData'), to: '/profil', icon: <PersonIcon /> }] : []),
        ...(user ? [{ label: t('nav.menuAccount.settings'), to: '/ustawienia', icon: <SettingsOutlinedIcon /> }] : []),
        ...(user ? [{ label: t('nav.menuAccount.about'), to: '/o-aplikacji', icon: <InfoOutlinedIcon /> }] : []),
        ...(isModerator ? [
            { label: t('nav.strefaButton'), to: '/strefa-urzednika', icon: <LocationCityOutlinedIcon /> },
            { label: t('nav.categoryModeration'), to: '/moderacja-kategorii', icon: <AdminPanelSettingsIcon />, badge: pendingCategorySuggestions },
            { label: 'Zgłoszone wiadomości', to: '/admin?tab=moderation', icon: <FlagOutlinedIcon />, badge: pendingReports },
            { label: 'Analityka i Raporty', to: '/admin?tab=analytics', icon: <QueryStatsOutlinedIcon /> },
        ] : []),
        ...(user?.role === 'admin' ? [{ label: t('nav.adminPanel'), to: '/admin', icon: <AdminPanelSettingsIcon /> }] : []),
    ];

    return (
        <Box sx={{ position: 'sticky', top: 0, zIndex: (t) => t.zIndex.appBar }}>
            <AppBar
                position="static"
                sx={{
                    backdropFilter: 'blur(14px)',
                    WebkitBackdropFilter: 'blur(14px)',
                    backgroundColor: 'rgba(255, 255, 255, 0.88)',
                    borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                    boxShadow: 'var(--shadow-nav)',
                }}
            >
                {/* Шапка на всю ширину (full-bleed) — на экранах >xl контейнер 1536 px
                    обрезал 6-ю кнопку меню администратора (S7) */}
                <Container maxWidth={false}>
                    <Toolbar disableGutters sx={{ minHeight: { xs: 62, md: 68 }, gap: 0.75, flexWrap: 'nowrap' }}>
                        <Logo onClick={() => {}} />

                        {/* Nawigacja desktopowa — bez zawijania do dwóch linii */}
                        {!isMobile && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: isCompactNav ? 0.25 : 1, flexWrap: 'nowrap', minWidth: 0 }}>
                                {navLinks.map((link) => (
                                    <Button
                                        key={link.to}
                                        color="inherit"
                                        component={RouterLink}
                                        to={link.to}
                                        startIcon={link.icon}
                                        sx={{
                                            ...navLinkSx,
                                            px: isCompactNav ? 1 : 1.5,
                                            fontSize: isCompactNav ? '0.82rem' : '0.875rem',
                                            '& .MuiButton-startIcon svg': { fontSize: isCompactNav ? 16 : 19 },
                                        }}
                                    >
                                        {link.label}
                                        {/* Инлайн-плашка количества — не обрезается overflow кнопки */}
                                        {Boolean(link.badge) && (
                                            <Box
                                                component="span"
                                                sx={{
                                                    ml: 0.75,
                                                    px: 0.6,
                                                    minWidth: 18,
                                                    height: 18,
                                                    borderRadius: 999,
                                                    bgcolor: '#EF4444',
                                                    color: '#fff',
                                                    fontWeight: 800,
                                                    fontSize: '0.62rem',
                                                    lineHeight: 1,
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {link.badge}
                                            </Box>
                                        )}
                                    </Button>
                                ))}
                            </Box>
                        )}
                        {isMobile && <Box sx={{ flexGrow: 1 }} />}

                        {/* Blok akcji po prawej */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, ml: 'auto', flexWrap: 'nowrap', flexShrink: 0 }}>
                            {/* Saldo punktów */}
                            <PointsBadge />

                            {/* Przełącznik ról demo (Mieszkaniec | Administrator | Urzędnik) */}
                            <DemoRoleSwitcher />

                            {/* Akcentowy przycisk zgłoszenia problemu */}
                            <Button
                                variant="contained"
                                component={RouterLink}
                                to="/nowe-zgloszenie"
                                startIcon={<AddIcon sx={{ fontSize: 20 }} />}
                                sx={{
                                    bgcolor: 'var(--accent-turquoise)',
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: '0.85rem',
                                    textTransform: 'none',
                                    whiteSpace: 'nowrap',
                                    px: isCompactNav ? 1.25 : 1.75,
                                    py: 0.75,
                                    borderRadius: '12px',
                                    boxShadow: 'var(--shadow-cta)',
                                    '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                }}
                            >
                                {t('nav.reportProblem')}
                            </Button>

                            {!isMobile && !isCompactNav && (
                                <Tooltip title={t('nav.searchTitle')}>
                                    <IconButton
                                        onClick={() => setSearchOpen(true)}
                                        size="small"
                                        sx={{
                                            color: 'var(--text-primary)',
                                            bgcolor: 'var(--bg-primary)',
                                            '&:hover': { bgcolor: 'var(--bg-secondary)' },
                                        }}
                                    >
                                        <SearchIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            )}

                            <NotificationsMenu />

                            {/* Panel dostępności: wysoki kontrast + rozmiar tekstu (WCAG) */}
                            <AccessibilityPanel />

                            {/* Przełącznik języka PL | EN | RU */}
                            <LanguageSwitcher />

                            {/* Profil / logowanie */}
                            {user ? (
                                <IconButton onClick={handleMenuOpen} size="small" sx={{ flexShrink: 0 }}>
                                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'var(--accent-turquoise)', fontSize: 14, fontWeight: 800 }}>
                                        {user.firstName?.[0]?.toUpperCase() || user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                                    </Avatar>
                                </IconButton>
                            ) : (
                                !isMobile && (
                                    <Button
                                        variant="outlined"
                                        component={RouterLink}
                                        to="/logowanie"
                                        sx={{
                                            borderColor: 'var(--accent-turquoise)',
                                            color: 'var(--accent-turquoise-hover)',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                            textTransform: 'none',
                                            whiteSpace: 'nowrap',
                                            px: 1.75,
                                        }}
                                    >
                                        {t('common.signIn')}
                                    </Button>
                                )
                            )}

                            {/* Burger / pełne menu */}
                            <Tooltip title={t('nav.menu')}>
                                <IconButton
                                    onClick={() => setDrawerOpen(true)}
                                    size="small"
                                    sx={{
                                        color: 'var(--text-primary)',
                                        bgcolor: 'var(--bg-primary)',
                                        '&:hover': { bgcolor: 'var(--bg-secondary)' },
                                    }}
                                >
                                    <MenuIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>

            {/* Menu użytkownika — pełna nawigacja „Więcej opcji” */}
            {user && (
                <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    slotProps={{ paper: { sx: { borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.08)', minWidth: 240 } } }}
                >
                    <MenuItem disabled>
                        <Box>
                            <Typography variant="body2" fontWeight={600}>{user.email}</Typography>
                            {user.role === 'admin' && (
                                <Chip label="Admin" size="small" color="secondary" sx={{ mt: 0.5 }} />
                            )}
                        </Box>
                    </MenuItem>
                    <Divider />
                    <MenuItem component={RouterLink} to="/moje-zgloszenia" onClick={handleMenuClose}>
                        <DashboardIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.myReports')}
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/moje-inicjatywy" onClick={handleMenuClose}>
                        <ForumOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.myInitiatives')}
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/profil" onClick={handleMenuClose}>
                        <PersonIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.myData')}
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/ustawienia" onClick={handleMenuClose}>
                        <SettingsOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.settings')}
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/o-aplikacji" onClick={handleMenuClose}>
                        <InfoOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.about')}
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/wsparcie" onClick={handleMenuClose}>
                        <HelpOutlineOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.help')}
                    </MenuItem>
                    <Divider />
                    <MenuItem onClick={handleLogout}>
                        <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                        {t('nav.menuAccount.logout')}
                    </MenuItem>
                </Menu>
            )}

            {/* Full-screen / slide-over menu */}
            <Drawer
                anchor="right"
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 400 }, borderRadius: '16px 0 0 16px' } }}
            >
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2.5, bgcolor: 'var(--bg-hero-gradient)' }}>
                        <Logo onClick={() => setDrawerOpen(false)} />
                        <IconButton onClick={() => setDrawerOpen(false)} aria-label={t('common.close')}>
                            <CloseIcon />
                        </IconButton>
                    </Stack>

                    <Box sx={{ px: 2.5, py: 2, overflowY: 'auto', flexGrow: 1 }}>
                        {user && (
                            <Box sx={{ mb: 2, p: 1.75, bgcolor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                                <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                                    {t('nav.loggedInAs')}
                                </Typography>
                                <Typography variant="body2" fontWeight={700} sx={{ color: 'var(--text-primary)' }}>
                                    {user.email}
                                </Typography>
                                {user.role === 'admin' && (
                                    <Chip label="Admin" size="small" color="secondary" sx={{ mt: 0.5 }} />
                                )}
                            </Box>
                        )}

                        <Button
                            fullWidth
                            variant="contained"
                            component={RouterLink}
                            to="/nowe-zgloszenie"
                            onClick={() => setDrawerOpen(false)}
                            startIcon={<AddIcon />}
                            sx={{
                                bgcolor: 'var(--accent-turquoise)',
                                '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                py: 1.25,
                                mb: 2,
                                fontWeight: 700,
                            }}
                        >
                            {t('nav.reportProblem')}
                        </Button>

                        <Typography variant="caption" sx={{ display: 'block', px: 1, mb: 1, color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.1em' }}>
                            {t('nav.portal')}
                        </Typography>
                        <List disablePadding>
                            {drawerPortalLinks.map((link) => (
                                <ListItem key={link.to} disablePadding sx={{ mb: 0.5 }}>
                                    <ListItemButton
                                        component={RouterLink}
                                        to={link.to}
                                        onClick={() => setDrawerOpen(false)}
                                        sx={{ borderRadius: 'var(--radius-md)', py: 1.25 }}
                                    >
                                        <ListItemIcon sx={{ minWidth: 38, color: 'var(--text-navy)' }}>{link.icon}</ListItemIcon>
                                        <ListItemText primary={link.label} primaryTypographyProps={{ fontWeight: 600 }} />
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        </List>

                        {drawerAccountLinks.length > 0 && (
                            <>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="caption" sx={{ display: 'block', px: 1, mb: 1, color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.1em' }}>
                                    {t('nav.account')}
                                </Typography>
                                <List disablePadding>
                                    {drawerAccountLinks.map((link) => (
                                        <ListItem key={link.to} disablePadding sx={{ mb: 0.5 }}>
                                            <ListItemButton
                                                component={RouterLink}
                                                to={link.to}
                                                onClick={() => setDrawerOpen(false)}
                                                sx={{ borderRadius: 'var(--radius-md)', py: 1.25 }}
                                            >
                                                <ListItemIcon sx={{ minWidth: 38, color: 'var(--text-navy)' }}>{link.icon}</ListItemIcon>
                                                <ListItemText primary={link.label} primaryTypographyProps={{ fontWeight: 600 }} />
                                            </ListItemButton>
                                        </ListItem>
                                    ))}
                                </List>
                            </>
                        )}

                        <Divider sx={{ my: 2 }} />

                        {!user && (
                            <Stack spacing={1.5} sx={{ px: 1 }}>
                                <Button
                                    variant="contained"
                                    component={RouterLink}
                                    to="/logowanie"
                                    onClick={() => setDrawerOpen(false)}
                                    sx={{
                                        bgcolor: 'var(--accent-turquoise)',
                                        '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                        py: 1.25,
                                    }}
                                >
                                    {t('common.signIn')}
                                </Button>
                                <Button
                                    variant="outlined"
                                    component={RouterLink}
                                    to="/rejestracja"
                                    onClick={() => setDrawerOpen(false)}
                                    sx={{ borderColor: 'var(--accent-turquoise)', color: 'var(--accent-turquoise-hover)', py: 1.25 }}
                                >
                                    {t('common.signUp')}
                                </Button>
                                <Stack direction="row" spacing={1} justifyContent="center">
                                    <IconButton size="small" onClick={() => { setDrawerOpen(false); setSearchOpen(true); }} aria-label={t('nav.searchTitle')}>
                                        <SearchIcon fontSize="small" />
                                    </IconButton>
                                    <IconButton size="small" component={RouterLink} to="/faq" onClick={() => setDrawerOpen(false)} aria-label={t('footer.links.faq')}>
                                        <HelpOutlineOutlinedIcon fontSize="small" />
                                    </IconButton>
                                </Stack>
                            </Stack>
                        )}
                        {user && (
                            <List disablePadding sx={{ px: 1 }}>
                                <ListItem disablePadding>
                                    <ListItemButton
                                        onClick={() => { setDrawerOpen(false); handleLogout(); }}
                                        sx={{ borderRadius: 'var(--radius-md)' }}
                                    >
                                        <ListItemIcon sx={{ minWidth: 38, color: '#EF4444' }}><LogoutIcon /></ListItemIcon>
                                        <ListItemText primary={t('nav.menuAccount.logout')} primaryTypographyProps={{ fontWeight: 600 }} />
                                    </ListItemButton>
                                </ListItem>
                            </List>
                        )}
                    </Box>
                </Box>
            </Drawer>

            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Box>
    );
};

export default Navbar;
