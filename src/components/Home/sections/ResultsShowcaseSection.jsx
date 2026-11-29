import { Box, Typography, Chip, Stack } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import SectionHeading from '../SectionHeading';
import BeforeAfterSlider from './BeforeAfterSlider';
import { SCENES } from '../../../utils/sceneArt';

// Sekcja 6: "Było / Stało się" — wyniki pracy portalu na przykładach.
const ResultsShowcaseSection = () => (
    <Box
        component="section"
        id="wyniki"
        sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 }, py: { xs: 10, md: 14 } }}
    >
        <SectionHeading
            eyebrow="WYNIKI PRACY PORTALU"
            title="Było / Stało się"
            description="Przeciągnij suwak i zobacz, jak zgłoszenia mieszkańców zmieniają konkretny adres. Te miejsca wyglądają tak dzięki Twoim zgłoszeniom."
        />

        <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 2.5,
        }}>
            {SCENES.map((scene) => (
                <Stack
                    key={scene.id}
                    spacing={1.5}
                    sx={{
                        bgcolor: 'var(--surface-white)',
                        borderRadius: 'var(--radius-xl)',
                        boxShadow: 'var(--shadow-card)',
                        border: '1px solid rgba(15, 23, 42, 0.06)',
                        p: 1.5,
                    }}
                >
                    <BeforeAfterSlider before={scene.before} after={scene.after} alt={scene.title} />
                    <Box sx={{ px: 1, pb: 1 }}>
                        <Typography sx={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.98rem', lineHeight: 1.3 }}>
                            {scene.title}
                        </Typography>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
                            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'var(--text-secondary)' }}>
                                <LocationOnOutlinedIcon sx={{ fontSize: 15 }} />
                                <Typography variant="caption">{scene.location}</Typography>
                            </Stack>
                            <Chip
                                icon={<CheckCircleOutlinedIcon sx={{ fontSize: 14 }} />}
                                label="Rozwiązane"
                                size="small"
                                sx={{
                                    bgcolor: 'rgba(46, 125, 50, 0.1)',
                                    color: '#2E7D32',
                                    fontWeight: 700,
                                    height: 22,
                                    '& .MuiChip-icon': { color: '#2E7D32' },
                                }}
                            />
                        </Stack>
                    </Box>
                </Stack>
            ))}
        </Box>
    </Box>
);

export default ResultsShowcaseSection;
