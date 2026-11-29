// DemoRoleSwitcher.jsx — szybki przełącznik ról dla prezentacji dyplomowej.
// Jeden klik: Mieszkaniec | Administrator | Urzędnik (ZDiUM / ZZM / MPWiK / Ekosystem).
// Konto mieszkaniec1.e2e@aktywnyobywatel.pl istnieje w bazie demo (hasło TestoweHaslo1!),
// konto administratora to admin@test.pl (admin123). Przełączenie = logowanie na konto
// docelowe (jeśli już zalogowany na właściwe — tylko nawigacja).
import { useState } from 'react';
import {
    Box, Chip, Divider, ListItemIcon, ListItemText, Menu, MenuItem,
    Typography, Button, IconButton, Tooltip, useMediaQuery, useTheme,
} from '@mui/material';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LocationCityOutlinedIcon from '@mui/icons-material/LocationCityOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

const DEMO_RESIDENT = { email: 'mieszkaniec1.e2e@aktywnyobywatel.pl', password: 'TestoweHaslo1!' };
const DEMO_ADMIN = { email: 'admin@test.pl', password: 'admin123' };

const OFFICER_TARGETS = [
    { code: 'ZDIUM', label: 'ZDiUM' },
    { code: 'ZZM', label: 'ZZM' },
    { code: 'MPWIK', label: 'MPWiK' },
    { code: 'EKOSYSTEM', label: 'Ekosystem' },
];

const DemoRoleSwitcher = () => {
    const { user, login } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    // Poniżej xl przycisk ikonowy — pełny podpis „Demo: role" zajmuje za dużo miejsca w pasku admina
    const isCompact = useMediaQuery(theme.breakpoints.down('xl'));
    const [anchorEl, setAnchorEl] = useState(null);
    const [busy, setBusy] = useState(null);

    if (!user) return null; // przełącznik widoczny po zalogowaniu (demo prezentacji)

    const isResident = user.role !== 'admin' && user.role !== 'moderator';
    const isAdmin = user.role === 'admin';
    const isOfficerView = isAdmin && String(window.location.pathname) === '/strefa-urzednika';
    const currentOfficerCode = new URLSearchParams(window.location.search).get('instytucja') || '';

    const switchTo = async ({ kind, target }) => {
        setAnchorEl(null);
        setBusy(kind + (target?.code ?? ''));
        try {
            const creds = kind === 'resident' ? DEMO_RESIDENT : DEMO_ADMIN;
            const already = kind === 'resident'
                ? isResident
                : isAdmin && (!target || (isOfficerView && currentOfficerCode === target.code));
            if (!already) {
                await login(creds.email, creds.password);
            }
            if (kind === 'resident') {
                navigate('/');
                toast.success(t('nav.roleSwitcher.switchedToResident'));
            } else if (target) {
                navigate(`/strefa-urzednika?instytucja=${target.code}`);
                toast.success(t('nav.roleSwitcher.switchedToOfficer', { name: target.label }));
            } else {
                navigate('/admin');
                toast.success(t('nav.roleSwitcher.switchedToAdmin'));
            }
        } catch {
            toast.error(t('nav.roleSwitcher.switchError'));
        } finally {
            setBusy(null);
        }
    };

    const item = ({ kind, target, icon, label, caption, active }) => (
        <MenuItem
            key={kind + (target?.code ?? '')}
            disabled={busy !== null}
            onClick={() => switchTo({ kind, target })}
            selected={active}
            sx={{ py: 1, alignItems: 'flex-start', gap: 0.5 }}
        >
            <ListItemIcon sx={{ minWidth: 34, mt: 0.25 }}>
                <Box sx={{
                    width: 26, height: 26, borderRadius: '8px', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    bgcolor: active ? 'rgba(20, 184, 166, 0.16)' : 'var(--bg-secondary)',
                    color: active ? '#0D9488' : 'var(--text-navy)',
                }}>
                    {icon}
                </Box>
            </ListItemIcon>
            <ListItemText
                primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Typography variant="body2" fontWeight={active ? 800 : 600}>{label}</Typography>
                        {active && <CheckOutlinedIcon sx={{ fontSize: 15, color: '#0D9488' }} />}
                    </Box>
                }
                secondary={caption}
                secondaryTypographyProps={{ variant: 'caption', color: 'text.secondary' }}
            />
        </MenuItem>
    );

    return (
        <>
            {isMobile || isCompact ? (
                <Tooltip title={t('nav.roleSwitcher.title')}>
                    <IconButton
                        onClick={(e) => setAnchorEl(e.currentTarget)}
                        size="small"
                        sx={{
                            color: 'var(--text-primary)',
                            bgcolor: 'var(--bg-primary)',
                            '&:hover': { bgcolor: 'var(--bg-secondary)' },
                        }}
                    >
                        <SwapHorizOutlinedIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            ) : (
                <Button
                    onClick={(e) => setAnchorEl(e.currentTarget)}
                    size="small"
                    startIcon={<SwapHorizOutlinedIcon sx={{ fontSize: 18 }} />}
                    sx={{
                        bgcolor: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        textTransform: 'none',
                        whiteSpace: 'nowrap',
                        borderRadius: '10px',
                        px: 1.25,
                        '&:hover': { bgcolor: 'var(--bg-secondary)' },
                    }}
                >
                    {t('nav.roleSwitcher.title')}
                </Button>
            )}

            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                slotProps={{ paper: { sx: { minWidth: 260, borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.08)' } } }}
            >
                <Box sx={{ px: 2, pt: 1, pb: 0.5 }}>
                    <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ letterSpacing: '0.08em' }}>
                        {t('nav.roleSwitcher.menuTitle')}
                    </Typography>
                </Box>

                {item({
                    kind: 'resident',
                    icon: <PersonOutlinedIcon fontSize="small" />,
                    label: t('nav.roleSwitcher.resident'),
                    caption: DEMO_RESIDENT.email,
                    active: isResident,
                })}
                {item({
                    kind: 'admin',
                    icon: <AdminPanelSettingsOutlinedIcon fontSize="small" />,
                    label: t('nav.roleSwitcher.admin'),
                    caption: DEMO_ADMIN.email,
                    active: isAdmin && !isOfficerView,
                })}

                <Divider sx={{ my: 0.5 }} />
                <Box sx={{ px: 2, py: 0.5 }}>
                    <Chip size="small" icon={<LocationCityOutlinedIcon sx={{ fontSize: 13 }} />}
                        label={t('nav.roleSwitcher.officerGroup')}
                        sx={{ fontWeight: 800, fontSize: '0.62rem', bgcolor: 'rgba(20, 184, 166, 0.12)', color: '#0D9488' }} />
                </Box>

                {OFFICER_TARGETS.map((target) => item({
                    kind: 'officer',
                    target,
                    icon: <LocationCityOutlinedIcon fontSize="small" />,
                    label: t('nav.roleSwitcher.officer', { name: target.label }),
                    caption: t('nav.roleSwitcher.officerCaption', { name: target.label }),
                    active: isAdmin && isOfficerView && currentOfficerCode === target.code,
                }))}
            </Menu>
        </>
    );
};

export default DemoRoleSwitcher;
