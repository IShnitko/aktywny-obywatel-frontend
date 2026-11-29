// StrefaUrzdnikaPage.jsx — dedykowana trasa /strefa-urzednika: pełny interfejs
// Strefy Urzędnika otwierany JEDNYM klikiem (bez przechodzenia przez Panel
// Administracyjny). Zawiera skróconą instrukcję trzech kanałów integracji (S7),
// wybór instytucji z parametru ?instytucja= oraz obie strefy pracy:
//  1) stanowisko pracownika instytucji (AdminOfficerTab),
//  2) konsola zewnętrznego API i rejestr dostarczeń (IntegrationInspector).
import { useSearchParams } from 'react-router-dom';
import { Container, Stack, Typography, Paper, Box, Alert } from '@mui/material';
import LocationCityOutlinedIcon from '@mui/icons-material/LocationCityOutlined';
import SyncAltOutlinedIcon from '@mui/icons-material/SyncAltOutlined';
import OutboundOutlinedIcon from '@mui/icons-material/OutboundOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import { useAdminData } from '../hooks/useAdminData';
import { useLanguage } from '../i18n/LanguageContext';
import AdminOfficerTab from './admin/AdminOfficerTab';

const CHANNELS = [
    { key: 'REST_PULL', icon: <SyncAltOutlinedIcon />, color: '#0E7490', bg: 'rgba(14, 116, 144, 0.1)' },
    { key: 'REST_PUSH', icon: <OutboundOutlinedIcon />, color: '#4338CA', bg: 'rgba(67, 56, 202, 0.1)' },
    { key: 'EMAIL', icon: <EmailOutlinedIcon />, color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.1)' },
];

const StrefaUrzdnikaPage = () => {
    const [searchParams] = useSearchParams();
    const { data, error } = useAdminData();
    const { t } = useLanguage();

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Stack spacing={2}>
                {/* Nagłówek */}
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Box sx={{
                        width: 46, height: 46, borderRadius: '14px', flexShrink: 0,
                        bgcolor: 'rgba(20, 184, 166, 0.14)', color: '#0D9488',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <LocationCityOutlinedIcon fontSize="medium" />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={800}>
                            {t('admin.strefa.title')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {t('admin.strefa.subtitle')}
                        </Typography>
                    </Box>
                </Stack>

                {/* Szybka instrukcja kanałów */}
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                    {CHANNELS.map(({ key, icon, color, bg }) => (
                        <Paper key={key} sx={{ p: 1.5, flex: 1, borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                <Box sx={{ color, width: 26, height: 26, borderRadius: '8px', bgcolor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {icon}
                                </Box>
                                <Typography variant="caption" fontWeight={800} sx={{ color, letterSpacing: '0.04em' }}>
                                    {t(`admin.integration.channelNames.${key}`)}
                                </Typography>
                            </Stack>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5 }}>
                                {t(`admin.strefa.channelCards.${key}`)}
                            </Typography>
                        </Paper>
                    ))}
                </Stack>

                {error && <Alert severity="warning">{error}</Alert>}

                {/* Pełny interfejs Strefy Urzędnika */}
                <AdminOfficerTab reports={data.reports} defaultInstitution={searchParams.get('instytucja') || ''} />
            </Stack>
        </Container>
    );
};

export default StrefaUrzdnikaPage;
