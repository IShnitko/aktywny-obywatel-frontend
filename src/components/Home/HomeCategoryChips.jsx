import { Box, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Route, Trash2, Trees, Droplets } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// Szybkie skróty do kategorii zgłoszeń — kategoria trafia do URL (?category=…),
// więc każda płytka otwiera formularz z już wybraną i podświetloną kategorią.
// Dla gości: przekierowanie na logowanie z powrotem na /nowe-zgloszenie?category=…

const QUICK_CATEGORIES = [
    { id: 'drogi',    label: 'Drogi i ulice',       Icon: Route,   category: 'roads' },
    { id: 'odpady',   label: 'Sprzątanie i odpady', Icon: Trash2,  category: 'cleaning' },
    { id: 'zielen',   label: 'Zieleń i parki',      Icon: Trees,   category: 'greenery' },
    { id: 'woda',     label: 'Woda i ścieki',       Icon: Droplets, category: 'water' },
];

const HomeCategoryChips = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const go = (category) => {
        // Kategoria zawsze w URL: /nowe-zgloszenie?category=roads
        const target = { pathname: '/nowe-zgloszenie', search: `?category=${category}` };
        if (!user) {
            navigate('/logowanie', { state: { from: target } });
            return;
        }
        navigate(target);
    };

    return (
        <Box>
            <Typography
                variant="caption"
                sx={{
                    display: 'block',
                    color: 'var(--text-secondary)',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    mb: 1,
                }}
            >
                SZYBKIE ZGŁOSZENIA:
            </Typography>
            <Box
                sx={{
                    display: 'flex',
                    gap: 1.5,
                    flexWrap: 'wrap',
                }}
            >
                {QUICK_CATEGORIES.map((c) => (
                    <Stack
                        key={c.id}
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        onClick={() => go(c.category)}
                        sx={{
                            bgcolor: 'var(--surface-white)',
                            borderRadius: 999,
                            px: 2, py: 1,
                            boxShadow: 'var(--shadow-card)',
                            border: '1px solid rgba(20, 184, 166, 0.25)',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            color: 'var(--text-primary)',
                            transition: 'all 0.15s ease',
                            '&:hover': {
                                borderColor: 'var(--accent-turquoise)',
                                transform: 'translateY(-2px)',
                            },
                            '&:active': { transform: 'scale(0.97)' },
                        }}
                    >
                        <Box sx={{ color: 'var(--accent-turquoise)', display: 'flex' }}>
                            <c.Icon size={17} strokeWidth={2.2} />
                        </Box>
                        <Typography variant="body2" fontWeight={500}>{c.label}</Typography>
                    </Stack>
                ))}
            </Box>
        </Box>
    );
};

export default HomeCategoryChips;
