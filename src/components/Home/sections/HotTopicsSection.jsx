import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Chip, Stack } from '@mui/material';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import WaterOutlinedIcon from '@mui/icons-material/WaterOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import SectionHeading from '../SectionHeading';
import { HOT_TOPICS } from '../../../data/homeContent';

const TOPIC_ICONS = {
    light: <LightbulbOutlinedIcon sx={{ fontSize: 34 }} />,
    water: <WaterOutlinedIcon sx={{ fontSize: 34 }} />,
    waste: <DeleteOutlineOutlinedIcon sx={{ fontSize: 34 }} />,
};

// Sekcja 5: aktualne, najczęściej zgłaszane tematy problemowe.
const HotTopicsSection = () => {
    const navigate = useNavigate();

    return (
        <Box
            component="section"
            id="tematy"
            className="ao-dot-pattern"
            sx={{
                bgcolor: 'var(--bg-secondary)',
                py: { xs: 10, md: 14 },
            }}
        >
            <Box sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 } }}>
                <SectionHeading
                    eyebrow="AKTUALNE TEMATY"
                    title="Aktualne tematy problemowe"
                    description="Tematy, które mieszkańcy zgłaszają najczęściej w tym tygodniu. Dołącz do zgłoszeń i przyspiesz rozwiązanie."
                    action={(
                        <Button
                            variant="outlined"
                            endIcon={<ArrowForwardIcon />}
                            onClick={() => navigate('/tematy')}
                            sx={{
                                borderColor: 'var(--accent-turquoise)',
                                color: 'var(--accent-turquoise-hover)',
                                fontWeight: 700,
                                '&:hover': {
                                    borderColor: 'var(--accent-turquoise-hover)',
                                    bgcolor: 'rgba(20, 184, 166, 0.08)',
                                },
                            }}
                        >
                            Wszystkie tematy
                        </Button>
                    )}
                />

                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                    gap: 2.5,
                }}>
                    {HOT_TOPICS.map((topic) => (
                        <Box
                            key={topic.id}
                            onClick={() => navigate('/nowe-zgloszenie', { state: { prefilledCategory: topic.category } })}
                            sx={{
                                bgcolor: topic.soft,
                                borderRadius: 'var(--radius-xl)',
                                border: '1px solid rgba(15, 23, 42, 0.06)',
                                p: 3,
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 2,
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-5px)',
                                    boxShadow: 'var(--shadow-card-hover)',
                                },
                            }}
                        >
                            <Stack direction="row" alignItems="center" justifyContent="space-between">
                                <Chip
                                    label={topic.area}
                                    size="small"
                                    sx={{
                                        bgcolor: '#FFFFFF',
                                        color: topic.color,
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        letterSpacing: '0.06em',
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                    }}
                                />
                                <Box sx={{ color: topic.color }}>
                                    {TOPIC_ICONS[topic.icon] ?? TOPIC_ICONS.light}
                                </Box>
                            </Stack>
                            <Typography sx={{
                                fontWeight: 800,
                                color: 'var(--text-primary)',
                                fontSize: '1.08rem',
                                lineHeight: 1.35,
                                flexGrow: 1,
                            }}>
                                {topic.title}
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={1} sx={{ color: topic.color, fontWeight: 700, fontSize: '0.85rem' }}>
                                <AddCircleOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                                Zgłoś przypadek
                            </Stack>
                        </Box>
                    ))}
                </Box>
            </Box>
        </Box>
    );
};

export default HotTopicsSection;
