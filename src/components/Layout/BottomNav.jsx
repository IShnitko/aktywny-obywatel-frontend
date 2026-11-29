import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import {
    Paper, BottomNavigation, BottomNavigationAction, Badge, Box,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/HomeOutlined';
import AppsIcon from '@mui/icons-material/AppsOutlined';
import TopicIcon from '@mui/icons-material/ListAltOutlined';
import BookmarkIcon from '@mui/icons-material/BookmarkBorderOutlined';
import MenuIcon from '@mui/icons-material/MenuOutlined';

// Mapowanie zakładki -> ścieżka. Kluczowe: kolejność jak na screenach.
// Etykiety w aktualnym języku (PL/EN/RU) — patrz useLanguage.

// Które ścieżki "mapują się" na którą zakładkę (żeby np. /nowe-zgloszenie nie gasiło zakładki Dom)
const pathToTab = (pathname) => {
    if (pathname === '/' || pathname.startsWith('/mapa') || pathname.startsWith('/nowe-zgloszenie')) return '/';
    if (pathname.startsWith('/aplikacje')) return '/aplikacje';
    if (pathname.startsWith('/tematy')) return '/tematy';
    if (pathname.startsWith('/ulubione')) return '/ulubione';
    if (pathname.startsWith('/wiecej') || pathname.startsWith('/dashboard')) return '/wiecej';
    return '/';
};

const BottomNav = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { t } = useLanguage();
    const value = pathToTab(pathname);

    const TABS = [
        { value: '/',                  label: t('bottomNav.home'),       icon: <HomeIcon /> },
        { value: '/aplikacje',         label: t('bottomNav.apps'),       icon: <AppsIcon /> },
        { value: '/tematy',            label: t('bottomNav.topics'),     icon: <TopicIcon /> },
        { value: '/ulubione',          label: t('bottomNav.favorites'),  icon: <BookmarkIcon /> },
        { value: '/wiecej',            label: t('bottomNav.more'),       icon: <MenuIcon />, badge: 69 },
    ];

    return (
        <Paper
            elevation={0}
            sx={{
                position: 'fixed',
                bottom: 0, left: 0, right: 0,
                zIndex: (t) => t.zIndex.appBar,
                display: { xs: 'block', md: 'none' }, // mobile-only
                borderRadius: 0,
            }}
        >
            <BottomNavigation
                showLabels
                value={value}
                onChange={(_, newVal) => navigate(newVal)}
            >
                {TABS.map((tab) => (
                    <BottomNavigationAction
                        key={tab.value}
                        value={tab.value}
                        label={tab.label}
                        icon={
                            tab.badge ? (
                                <Badge
                                    badgeContent={tab.badge}
                                    color="primary"
                                    sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16 } }}
                                >
                                    {tab.icon}
                                </Badge>
                            ) : tab.icon
                        }
                    />
                ))}
            </BottomNavigation>
            {/* Wcięcie bezpieczeństwa pod home indicator (iOS) */}
            <Box sx={{ height: 'env(safe-area-inset-bottom)' }} />
        </Paper>
    );
};

export default BottomNav;
