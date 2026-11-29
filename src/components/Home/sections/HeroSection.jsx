import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Chip, Stack } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RecentReportsCarousel from '../RecentReportsCarousel';
import HomeCategoryChips from '../HomeCategoryChips';
import usePortalData from '../../../hooks/usePortalData';
import heroPhoto from '../../../assets/luk_wro-centennial-hall.jpg';

// Foto: Hala Stulecia — https://pixabay.com/photos/centennial-hall-wroclaw-poland-4496672/
// Zdjęcie jest tonowane duo-tone i przycinane do organicznego kształtu,
// aby pełniło rolę architektonicznej ilustracji po prawej stronie hero.

const HeroSection = () => {
    const navigate = useNavigate();
    const { stats, loading } = usePortalData();

    return (
        <Box
            component="section"
            sx={{
                background: 'var(--bg-hero-gradient)',
                position: 'relative',
                overflow: 'hidden',
            }}
        >
            {/* Dekoracyjne, rozmyte plamy tła */}
            <Box sx={{
                position: 'absolute', top: -120, right: -80,
                width: 420, height: 420, borderRadius: '50%',
                background: 'rgba(45, 212, 191, 0.25)', filter: 'blur(90px)',
            }} />
            <Box sx={{
                position: 'absolute', bottom: -60, left: -100,
                width: 380, height: 380, borderRadius: '50%',
                background: 'rgba(30, 58, 138, 0.10)', filter: 'blur(90px)',
            }} />

            <Box sx={{
                maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 },
                position: 'relative',
                pt: { xs: 6, md: 9 },
            }}>
                <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={{ xs: 5, md: 6 }}
                    alignItems="center"
                >
                    {/* ---------------- Lewa kolumna: typografia + CTA ---------------- */}
                    <Box sx={{ flex: '1 1 55%', minWidth: 0 }}>
                        <Chip
                            icon={<CampaignOutlinedIcon sx={{ fontSize: 16 }} />}
                            label="PORTAL MIESZKAŃCÓW WROCŁAWIA"
                            sx={{
                                bgcolor: '#FFFFFF',
                                color: 'var(--text-navy)',
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                letterSpacing: '0.14em',
                                py: 2.25,
                                px: 0.5,
                                boxShadow: 'var(--shadow-card)',
                                border: '1px solid rgba(20, 184, 166, 0.35)',
                                '& .MuiChip-icon': { color: 'var(--accent-turquoise)' },
                            }}
                        />

                        <Typography
                            variant="h1"
                            sx={{
                                color: 'var(--text-navy)',
                                fontWeight: 900,
                                fontSize: { xs: '2.3rem', sm: '3rem', lg: '3.6rem' },
                                lineHeight: 1.08,
                                mt: 2.5,
                                mb: 2,
                                textTransform: 'uppercase',
                            }}
                        >
                            Razem czynimy nasze miasto{' '}
                            <Box
                                component="span"
                                sx={{
                                    background: 'linear-gradient(90deg, #14B8A6, #0D9488)',
                                    WebkitBackgroundClip: 'text',
                                    backgroundClip: 'text',
                                    color: 'transparent',
                                }}
                            >
                                lepszym!
                            </Box>
                        </Typography>

                        <Typography sx={{
                            color: 'var(--text-secondary)',
                            fontSize: { xs: '1rem', md: '1.1rem' },
                            lineHeight: 1.7,
                            maxWidth: 560,
                            mb: 3.5,
                        }}>
                            Zgłaszaj problemy, oceniaj pomysły sąsiadów i obserwuj,
                            jak Twoje zgłoszenia zmieniają Wrocław. Razem mamy realny wpływ
                            na nasze podwórka, ulice i parki.
                        </Typography>

                        {/* CTA */}
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                            <Button
                                variant="contained"
                                size="large"
                                startIcon={<SendIcon sx={{ transform: 'rotate(-15deg)' }} />}
                                onClick={() => navigate('/nowe-zgloszenie')}
                                sx={{
                                    bgcolor: 'var(--accent-turquoise)',
                                    color: '#fff',
                                    fontSize: '1.05rem',
                                    fontWeight: 800,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.04em',
                                    px: 4.5,
                                    py: 1.9,
                                    borderRadius: '16px',
                                    boxShadow: 'var(--shadow-cta)',
                                    '&:hover': {
                                        bgcolor: 'var(--accent-turquoise-hover)',
                                        transform: 'translateY(-2px)',
                                        boxShadow: '0 16px 34px -6px rgba(13, 148, 136, 0.5)',
                                    },
                                    transition: 'all 0.2s ease',
                                }}
                            >
                                Zgłoś problem
                            </Button>
                            <Button
                                variant="text"
                                endIcon={<ArrowForwardIcon />}
                                href="#o-portalu"
                                sx={{
                                    color: 'var(--text-navy)',
                                    fontWeight: 600,
                                    px: 2,
                                    '&:hover': { bgcolor: 'rgba(20, 184, 166, 0.08)' },
                                }}
                            >
                                Czym jest Aktywny Obywatel?
                            </Button>
                        </Stack>

                        {/* Szybkie kategorie zgłoszeń */}
                        <Box sx={{ mt: 3 }}>
                            <HomeCategoryChips />
                        </Box>

                        {/* Mini-blok Nowości na portalu */}
                        <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{
                                mt: 3.5,
                                bgcolor: 'rgba(255, 255, 255, 0.75)',
                                backdropFilter: 'blur(8px)',
                                border: '1px solid rgba(20, 184, 166, 0.25)',
                                borderRadius: 'var(--radius-md)',
                                p: 1.5,
                                maxWidth: 520,
                            }}
                        >
                            <Box sx={{
                                width: 40, height: 40, borderRadius: '10px', flexShrink: 0,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                bgcolor: 'var(--accent-soft)',
                                color: 'var(--accent-turquoise-hover)',
                            }}>
                                <CampaignOutlinedIcon fontSize="small" />
                            </Box>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant="caption" sx={{ color: 'var(--accent-turquoise-hover)', fontWeight: 700, letterSpacing: '0.08em' }}>
                                    NOWOŚCI NA PORTALU
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }} noWrap>
                                    Nowe usługi dla Twojego domu i osiedla
                                </Typography>
                            </Box>
                            <Button
                                size="small"
                                href="#aktualnosci"
                                sx={{ ml: 'auto', color: 'var(--text-navy)', fontWeight: 700, flexShrink: 0 }}
                            >
                                Więcej
                            </Button>
                        </Stack>
                    </Box>

                    {/* ---------------- Prawa kolumna: zdjęcie w kształcie blob ---------------- */}
                    <Box
                        sx={{
                            flex: '1 1 45%',
                            minWidth: 0,
                            display: 'flex',
                            justifyContent: 'center',
                            position: 'relative',
                            width: '100%',
                        }}
                    >
                        <Box sx={{ position: 'relative', width: '100%', maxWidth: 480 }}>
                            {/* pierścień pod zdjęciem */}
                            <Box sx={{
                                position: 'absolute',
                                inset: { xs: -10, md: -14 },
                                borderRadius: '58% 42% 55% 45% / 45% 55% 45% 55%',
                                border: '2px dashed rgba(20, 184, 166, 0.5)',
                            }} />
                            <Box sx={{
                                position: 'relative',
                                width: '100%',
                                aspectRatio: '4 / 4.4',
                                borderRadius: '58% 42% 55% 45% / 45% 55% 45% 55%',
                                overflow: 'hidden',
                                boxShadow: '0 30px 60px -15px rgba(15, 23, 42, 0.25)',
                                border: '6px solid #FFFFFF',
                            }}>
                                {/* zdjęcie w skali szarości */}
                                <Box
                                    component="img"
                                    src={heroPhoto}
                                    alt="Hala Stulecia we Wrocławiu"
                                    sx={{
                                        width: '100%', height: '100%',
                                        objectFit: 'cover',
                                        filter: 'grayscale(1) contrast(1.05) brightness(1.05)',
                                    }}
                                />
                                {/* duotone: nakładki multiply + screen w kolorach portalu */}
                                <Box sx={{
                                    position: 'absolute', inset: 0,
                                    background: 'linear-gradient(135deg, #0D9488 0%, #1E3A8A 100%)',
                                    mixBlendMode: 'multiply',
                                }} />
                                <Box sx={{
                                    position: 'absolute', inset: 0,
                                    background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.55) 0%, rgba(30, 58, 138, 0.4) 100%)',
                                    mixBlendMode: 'screen',
                                    opacity: 0.55,
                                }} />
                            </Box>

                            {/* pływające statystyki — dane wprost z API portalu */}
                            <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                                sx={{
                                    position: 'absolute',
                                    left: { xs: -6, md: -28 },
                                    bottom: 36,
                                    bgcolor: '#FFFFFF',
                                    borderRadius: '14px',
                                    boxShadow: 'var(--shadow-card-hover)',
                                    px: 2, py: 1.25,
                                }}
                            >
                                <CheckCircleOutlineIcon sx={{ color: 'var(--accent-turquoise)', fontSize: 26 }} />
                                <Box>
                                    <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.1 }}>
                                        {loading ? '…' : stats.resolved.toLocaleString('pl-PL')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                                        rozwiązanych zgłoszeń
                                    </Typography>
                                </Box>
                            </Stack>
                            <Chip
                                label={loading ? '…' : `${stats.inProgress.toLocaleString('pl-PL')} w realizacji`}
                                sx={{
                                    position: 'absolute',
                                    right: { xs: -4, md: -18 },
                                    top: 44,
                                    bgcolor: 'var(--navy-deep)',
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    px: 1,
                                    py: 2,
                                    whiteSpace: 'nowrap',
                                    boxShadow: 'var(--shadow-card-hover)',
                                }}
                            />
                        </Box>
                    </Box>
                </Stack>

                {/* ---------------- Karuzela zgłoszeń zintegrowana z hero ---------------- */}
                <Box sx={{ pt: { xs: 6, md: 7 }, pb: { xs: 5, md: 6 } }}>
                    <RecentReportsCarousel />
                </Box>
            </Box>
        </Box>
    );
};

export default HeroSection;
