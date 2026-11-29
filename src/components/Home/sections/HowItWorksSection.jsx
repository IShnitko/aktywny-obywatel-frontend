import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Chip, Stack } from '@mui/material';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import StarsOutlinedIcon from '@mui/icons-material/StarsOutlined';
import heroPhoto from '../../../assets/luk_wro-centennial-hall.jpg';
import { useAuth } from '../../../context/AuthContext';

// Sekcja 7: "Potwierdzaj realizację pomysłów" — timeline 3 kroków + karta zdjęcia.
// Foto: Hala Stulecia — https://pixabay.com/photos/centennial-hall-wroclaw-poland-4496672/

const STEPS = [
    {
        number: '01',
        title: 'Zrób zdjęcie',
        description: 'Sfotografuj zrealizowany pomysł lub naprawione miejsce w swojej okolicy.',
    },
    {
        number: '02',
        title: 'Prześlij na portal',
        description: 'Dodaj zdjęcie do zgłoszenia jednym kliknięciem — prosto z telefonu.',
    },
    {
        number: '03',
        title: 'Odbierz nagrodę',
        description: 'Zbieraj punkty i wymieniaj je na nagrody od miasta.',
    },
];

const HowItWorksSection = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    return (
        <Box
            component="section"
            id="o-portalu"
            className="ao-dot-pattern ao-section-decor"
            sx={{
                bgcolor: 'var(--bg-secondary)',
                py: { xs: 10, md: 14 },
            }}
        >
            <Box sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 } }}>
                <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={{ xs: 5, md: 8 }}
                    alignItems="center"
                >
                    {/* Lewa kolumna: opis + timeline */}
                    <Box sx={{ flex: '1 1 52%', minWidth: 0 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                display: 'inline-block',
                                bgcolor: 'var(--accent-soft)',
                                color: 'var(--accent-turquoise-hover)',
                                fontWeight: 800,
                                letterSpacing: '0.16em',
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 999,
                                mb: 2,
                            }}
                        >
                            JAK TO DZIAŁA
                        </Typography>
                        <Typography variant="h2" sx={{
                            color: 'var(--text-primary)',
                            fontWeight: 800,
                            fontSize: { xs: '1.65rem', md: '2.1rem' },
                            mb: 1.5,
                        }}>
                            Potwierdzaj realizację pomysłów
                        </Typography>
                        <Typography sx={{
                            color: 'var(--text-secondary)',
                            fontSize: '1rem',
                            lineHeight: 1.7,
                            mb: 4,
                            maxWidth: 540,
                        }}>
                            Dziel się unikalnymi zdjęciami zrealizowanych pomysłów
                            i odbieraj do 1000 punktów miesięcznie!
                        </Typography>

                        {/* Timeline */}
                        <Box sx={{ position: 'relative', pl: { xs: 0, sm: 1 } }}>
                            {/* pionowa linia łącząca kroki */}
                            <Box sx={{
                                position: 'absolute',
                                left: 38,
                                top: 30,
                                bottom: 40,
                                width: 2,
                                background: 'linear-gradient(180deg, rgba(20,184,166,0.5), rgba(45,212,191,0.15))',
                                display: { xs: 'none', sm: 'block' },
                            }} />
                            {STEPS.map((step) => (
                                <Stack
                                    key={step.number}
                                    direction="row"
                                    spacing={2.5}
                                    alignItems="flex-start"
                                    sx={{ mb: 3.5, position: 'relative' }}
                                >
                                    <Typography sx={{
                                        fontSize: { xs: '2.2rem', md: '2.6rem' },
                                        fontWeight: 900,
                                        lineHeight: 1,
                                        color: 'var(--accent-turquoise)',
                                        minWidth: 76,
                                        fontVariantNumeric: 'tabular-nums',
                                    }}>
                                        {step.number}
                                    </Typography>
                                    <Box sx={{ pt: 0.5 }}>
                                        <Typography sx={{
                                            fontWeight: 800,
                                            color: 'var(--text-navy)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            mb: 0.5,
                                        }}>
                                            {step.title}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
                                            {step.description}
                                        </Typography>
                                    </Box>
                                </Stack>
                            ))}
                        </Box>

                        <Button
                            variant="contained"
                            size="large"
                            startIcon={<PhotoCameraOutlinedIcon />}
                            // Zalogowani idą prosto do zgłoszenia ze zdjęciem;
                            // goście najpierw zakładają konto (WF-02).
                            onClick={() => (user ? navigate('/nowe-zgloszenie') : navigate('/rejestracja'))}
                            sx={{
                                bgcolor: 'var(--accent-turquoise)',
                                color: '#fff',
                                fontWeight: 800,
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                px: 4,
                                py: 1.75,
                                borderRadius: '14px',
                                boxShadow: 'var(--shadow-cta)',
                                mt: 1,
                                '&:hover': {
                                    bgcolor: 'var(--accent-turquoise-hover)',
                                    transform: 'translateY(-2px)',
                                },
                                transition: 'all 0.2s ease',
                            }}
                        >
                            Prześlij zdjęcie
                        </Button>
                    </Box>

                    {/* Prawa kolumna: karta ze zdjęciem */}
                    <Box sx={{ flex: '1 1 48%', minWidth: 0, display: 'flex', justifyContent: 'center', width: '100%' }}>
                        <Box sx={{ position: 'relative', width: '100%', maxWidth: 460 }}>
                            <Box sx={{
                                position: 'absolute',
                                inset: -12,
                                borderRadius: 'var(--radius-xl)',
                                background: 'linear-gradient(135deg, rgba(20,184,166,0.25), rgba(30,58,138,0.15))',
                                filter: 'blur(6px)',
                            }} />
                            <Box sx={{
                                position: 'relative',
                                borderRadius: 'var(--radius-xl)',
                                overflow: 'hidden',
                                boxShadow: '0 30px 60px -15px rgba(15, 23, 42, 0.25)',
                                border: '6px solid #FFFFFF',
                            }}>
                                <Box
                                    component="img"
                                    src={heroPhoto}
                                    alt="Zrealizowany projekt miejski we Wrocławiu"
                                    sx={{
                                        width: '100%',
                                        aspectRatio: '4 / 3.2',
                                        objectFit: 'cover',
                                        display: 'block',
                                        filter: 'saturate(0.85) brightness(1.04)',
                                    }}
                                />
                                <Box sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: 'linear-gradient(180deg, rgba(15,23,42,0) 55%, rgba(15,23,42,0.35) 100%)',
                                }} />

                                {/* Badge punkty */}
                                <Chip
                                    icon={<StarsOutlinedIcon sx={{ fontSize: 16 }} />}
                                    label="do 1000 pkt / mies."
                                    sx={{
                                        position: 'absolute',
                                        bottom: 14,
                                        left: 14,
                                        bgcolor: 'rgba(255, 255, 255, 0.92)',
                                        color: 'var(--text-navy)',
                                        fontWeight: 800,
                                        fontSize: '0.78rem',
                                        py: 2,
                                        backdropFilter: 'blur(6px)',
                                        '& .MuiChip-icon': { color: 'var(--accent-turquoise)' },
                                    }}
                                />
                            </Box>
                        </Box>
                    </Box>
                </Stack>
            </Box>
        </Box>
    );
};

export default HowItWorksSection;
