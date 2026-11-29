// AboutPage.jsx — Informacje o aplikacji (/o-aplikacji): misja, architektura
// współpracy z miastem, technologia, wersja systemu i zespół.
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Box, Typography, Stack, Paper, Chip, Divider } from '@mui/material';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout, { InfoSection } from '../components/Common/InfoPageLayout';
import { CityLogoMark } from '../components/Common/CityLogo';

const AboutPage = () => {
    const { t } = useLanguage();

    return (
        <InfoPageLayout
            icon={<InfoOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.about.title')}
            subtitle={t('pages.about.subtitle')}
        >
            {/* Misja + logo */}
            <Paper sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 2.5 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center">
                    <CityLogoMark size={84} />
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" fontWeight={800}>{t('pages.about.missionTitle')}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.85, mt: 1 }}>
                            {t('pages.about.missionText')}
                        </Typography>
                    </Box>
                </Stack>
            </Paper>

            <InfoSection
                title={t('pages.about.architectureTitle')}
                items={[t('pages.about.archA'), t('pages.about.archB'), t('pages.about.archC')]}
            />

            <InfoSection
                title={t('pages.about.techTitle')}
                items={[t('pages.about.techA'), t('pages.about.techB'), t('pages.about.techC')]}
            />

            {/* Wersja + zespół */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', bgcolor: 'var(--navy-deep)', color: '#fff' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
                    <Box>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em', fontWeight: 800 }}>
                            {t('pages.about.versionTitle').toUpperCase()}
                        </Typography>
                        <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
                            {t('pages.about.version')}
                        </Typography>
                    </Box>
                    <Chip label="Modulith · PostgreSQL · MinIO" sx={{ bgcolor: 'rgba(45, 212, 191, 0.16)', color: '#2DD4BF', fontWeight: 700 }} />
                </Stack>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)', my: 2 }} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em', fontWeight: 800 }}>
                    {t('pages.about.teamTitle').toUpperCase()}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', mt: 0.5, lineHeight: 1.8 }}>
                    {t('pages.about.teamA')}
                    <br />
                    {t('pages.about.teamB')}
                </Typography>
            </Paper>
        </InfoPageLayout>
    );
};

export default AboutPage;
