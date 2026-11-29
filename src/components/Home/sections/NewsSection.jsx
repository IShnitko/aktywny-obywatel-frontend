import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Chip, Stack, CircularProgress, Dialog, DialogContent, DialogActions, DialogTitle } from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import SectionHeading from '../SectionHeading';
import { AttributionBadge } from '../../Common/ReportPhoto';
import { getWroclawNews } from '../../../services/newsService';

// Sekcja 9: PRAWDZIWE aktualności miasta — kanał RSS wroclaw.pl (z fallbackiem
// do zapisanych realnych wiadomości). Kliknięcie karty otwiera pełny artykuł
// na wroclaw.pl w nowej karcie (treści portalu na licencji CC BY 3.0).
const NewsSection = () => {
    const navigate = useNavigate();
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [details, setDetails] = useState(null); // otwarta wiadomość

    useEffect(() => {
        let mounted = true;
        getWroclawNews(9)
            .then((items) => { if (mounted) setNews(items); })
            .catch(() => { if (mounted) setNews([]); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, []);

    const openSource = (item) => {
        if (item?.url) window.open(item.url, '_blank', 'noopener,noreferrer');
    };

    return (
        <Box
            component="section"
            id="aktualnosci"
            className="ao-section-decor"
            sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 }, py: { xs: 10, md: 14 } }}
        >
            <SectionHeading
                eyebrow="AKTUALNOŚCI"
                title="Ostatnie wiadomości portalu"
                description="Prawdziwe wiadomości z Wrocławia — inwestycje, remonty dróg, komunikacja i życie miasta. Źródło: oficjalny portal wroclaw.pl (CC BY 3.0)."
                action={(
                    <Button
                        variant="text"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => navigate('/wiecej')}
                        sx={{
                            color: 'var(--text-navy)',
                            fontWeight: 700,
                            '&:hover': { bgcolor: 'rgba(30, 58, 138, 0.06)' },
                        }}
                    >
                        Wszystkie aktualności
                    </Button>
                )}
            />

            {loading ? (
                <Stack alignItems="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} sx={{ color: 'var(--accent-turquoise)' }} />
                    <Typography variant="caption" sx={{ mt: 1.5, color: 'var(--text-secondary)' }}>
                        Ładuję aktualności z wroclaw.pl…
                    </Typography>
                </Stack>
            ) : (
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                    gap: 2.5,
                }}>
                    {news.map((news_item) => (
                        <Box
                            key={news_item.id ?? news_item.url}
                            onClick={() => setDetails(news_item)}
                            sx={{
                                bgcolor: 'var(--surface-white)',
                                borderRadius: 'var(--radius-xl)',
                                boxShadow: 'var(--shadow-card)',
                                border: '1px solid rgba(15, 23, 42, 0.06)',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-5px)',
                                    boxShadow: 'var(--shadow-card-hover)',
                                    '& .news-read': { color: 'var(--accent-turquoise-hover)' },
                                },
                            }}
                        >
                            {/* Zdjęcie (z RSS lub Commons) + atrybucja autorów otwartych zdjęć */}
                            <Box sx={{
                                height: 150,
                                position: 'relative',
                                overflow: 'hidden',
                                bgcolor: 'linear-gradient(135deg, #14B8A6, #1E3A8A)',
                                background: 'linear-gradient(135deg, #14B8A6 0%, #1E3A8A 100%)',
                            }}>
                                {news_item.photoUrl ? (
                                    <Box
                                        component="img"
                                        src={news_item.photoUrl}
                                        alt={news_item.title}
                                        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    />
                                ) : null}
                                {!news_item.photoUrl && (
                                    <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 900, fontSize: '1.6rem', letterSpacing: '0.06em' }}>
                                            WROCŁAW
                                        </Typography>
                                    </Box>
                                )}
                                {news_item.photoAttribution && (
                                    <AttributionBadge text={news_item.photoAttribution} />
                                )}
                            </Box>

                            <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                                    <Chip
                                        label={news_item.tag || 'MIASTO'}
                                        size="small"
                                        sx={{
                                            bgcolor: 'rgba(20, 184, 166, 0.12)',
                                            color: 'var(--accent-turquoise-hover)',
                                            fontWeight: 800,
                                            fontSize: '0.66rem',
                                            letterSpacing: '0.08em',
                                            height: 24,
                                        }}
                                    />
                                    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'var(--text-secondary)' }}>
                                        <CalendarTodayOutlinedIcon sx={{ fontSize: 13 }} />
                                        <Typography variant="caption">{news_item.date}</Typography>
                                    </Stack>
                                </Stack>
                                <Typography sx={{
                                    fontWeight: 800,
                                    color: 'var(--text-primary)',
                                    fontSize: '1.02rem',
                                    lineHeight: 1.35,
                                    mb: 1,
                                    display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                }}>
                                    {news_item.title}
                                </Typography>
                                <Typography variant="body2" sx={{
                                    color: 'var(--text-secondary)', flexGrow: 1,
                                    display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                }}>
                                    {news_item.excerpt}
                                </Typography>
                                <Box sx={{
                                    mt: 2,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    fontWeight: 700,
                                    fontSize: '0.85rem',
                                    color: 'var(--text-navy)',
                                    transition: 'color 0.2s ease',
                                }} className="news-read">
                                    <Stack direction="row" alignItems="center" spacing={0.5}>
                                        Czytaj więcej
                                        <ArrowForwardIcon sx={{ fontSize: 16 }} />
                                    </Stack>
                                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                                        {news_item.source || 'wroclaw.pl'}
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>
                    ))}
                </Box>
            )}

            {/* Okno szczegółów — wstępna + pełny artykuł u źródła */}
            <Dialog open={Boolean(details)} onClose={() => setDetails(null)} maxWidth="sm" fullWidth>
                {details && (
                    <>
                        {details.photoUrl && (
                            <Box sx={{ position: 'relative', height: 200, overflow: 'hidden' }}>
                                <Box component="img" src={details.photoUrl} alt={details.title}
                                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                {details.photoAttribution && <AttributionBadge text={details.photoAttribution} />}
                            </Box>
                        )}
                        <DialogTitle sx={{ fontWeight: 800, lineHeight: 1.35, pr: 4 }}>
                            {details.title}
                        </DialogTitle>
                        <DialogContent>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5, color: 'text.secondary' }}>
                                <CalendarTodayOutlinedIcon sx={{ fontSize: 14 }} />
                                <Typography variant="caption">{details.date}</Typography>
                                <span>·</span>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>Źródło: {details.source || 'wroclaw.pl'}</Typography>
                            </Stack>
                            <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                                {details.excerpt}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                                Pełny artykuł otworzy się na oficjalnym portalu miasta (nowa karta).
                            </Typography>
                        </DialogContent>
                        <DialogActions sx={{ px: 2.5, pb: 2 }}>
                            <Button onClick={() => setDetails(null)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                                Zamknij
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<OpenInNewOutlinedIcon />}
                                onClick={() => openSource(details)}
                                sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                            >
                                Otwórz artykuł w wroclaw.pl
                            </Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>
        </Box>
    );
};

export default NewsSection;
