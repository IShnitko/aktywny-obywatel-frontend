// MediaPage.jsx — Dla mediów (/dla-mediow): press-kit, statystyki do publikacji,
// materiały graficzne i kontakt prasowy.
import { useEffect, useState } from 'react';
import NewspaperOutlinedIcon from '@mui/icons-material/NewspaperOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import {
    Box, Typography, Stack, Paper, Grid, Button, Chip, Divider,
} from '@mui/material';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout, { InfoSection } from '../components/Common/InfoPageLayout';
import { statsService } from '../services/statsService';
import { CityLogoMark } from '../components/Common/CityLogo';

const MediaPage = () => {
    const { t } = useLanguage();
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        statsService.getSummary().then(setSummary).catch(() => {});
    }, []);

    const tiles = [
        { label: t('pages.stats.monthlyReports'), value: summary?.total ?? '—' },
        { label: t('status.RESOLVED'), value: summary?.resolved ?? '—' },
        { label: t('initiative.badges.confirmed'), value: summary?.initiativesCompleted ?? '—' },
        { label: t('home.hero.statInitiatives'), value: summary?.initiatives ?? '—' },
    ];

    return (
        <InfoPageLayout
            icon={<NewspaperOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.media.title')}
            subtitle={t('pages.media.subtitle')}
        >
            {/* Statystyki do publikacji */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 3 }}>
                <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>{t('pages.media.statsTitle')}</Typography>
                <Grid container spacing={1.5}>
                    {tiles.map((tile) => (
                        <Grid item xs={6} sm={3} key={tile.label}>
                            <Box sx={{ textAlign: 'center', p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}>
                                <Typography sx={{ fontWeight: 900, fontSize: '1.6rem', color: 'var(--accent-turquoise-hover)' }}>
                                    {tile.value}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">{tile.label}</Typography>
                            </Box>
                        </Grid>
                    ))}
                </Grid>
            </Paper>

            {/* Materiały do pobrania */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 3 }}>
                <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>{t('pages.media.downloadTitle')}</Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                    <Box sx={{
                        display: 'inline-flex', alignItems: 'center', gap: 1.5, p: 2,
                        borderRadius: '12px', bgcolor: 'var(--bg-secondary)', flex: 1,
                    }}>
                        <CityLogoMark size={44} withShadow={false} />
                        <Typography variant="body2" fontWeight={700}>aktywny-obywatel-logo.svg</Typography>
                    </Box>
                    <Button
                        variant="contained"
                        href="/logo.svg"
                        download="aktywny-obywatel-logo.svg"
                        startIcon={<DownloadOutlinedIcon />}
                        sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                    >
                        {t('pages.media.logoDownload')}
                    </Button>
                </Stack>
            </Paper>

            {/* Księga znaku */}
            <InfoSection
                title={t('pages.media.brandTitle')}
                items={[t('pages.media.brandA'), t('pages.media.brandB'), t('pages.media.brandC')]}
            />

            {/* Kontakt + cytat */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 3 }}>
                <Typography variant="h6" fontWeight={800} sx={{ mb: 1.5 }}>{t('pages.media.contactTitle')}</Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
                    <Box>
                        <Typography variant="body1" fontWeight={800}>{t('pages.media.contactName')}</Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                            <MailOutlinedIcon sx={{ fontSize: 16, color: 'var(--accent-turquoise-hover)' }} />
                            <Typography variant="body2" color="text.secondary">redakcja@aktywnyobywatel.pl</Typography>
                        </Stack>
                    </Box>
                    <Chip label="24 h" sx={{ fontWeight: 800, bgcolor: 'rgba(20, 184, 166, 0.12)', color: '#0D9488' }} />
                </Stack>
                <Divider sx={{ my: 2.5 }} />
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <FormatQuoteOutlinedIcon sx={{ color: 'var(--accent-turquoise)', transform: 'scaleX(-1)' }} />
                    <Box>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
                            {t('pages.media.quoteTitle').toUpperCase()}
                        </Typography>
                        <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'var(--text-primary)', mt: 0.5, lineHeight: 1.8 }}>
                            {t('pages.media.quote')}
                        </Typography>
                    </Box>
                </Stack>
            </Paper>
        </InfoPageLayout>
    );
};

export default MediaPage;
