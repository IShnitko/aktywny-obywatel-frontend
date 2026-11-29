// SupportPage.jsx — Wsparcie techniczne (/wsparcie): status serwerów,
// formularz zgłoszenia do supportu i kontakt z dyżurnym portalu.
import { useState } from 'react';
import {
    Container, Box, Typography, Stack, Paper, TextField, Button,
    Chip, Grid, Divider, Alert,
} from '@mui/material';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined';
import FormMailOutlinedIcon from '@mui/icons-material/ForwardToInboxOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { Link as RouterLink } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout from '../components/Common/InfoPageLayout';

const SERVICES = [
    { key: 'servicePortal', state: 'up' },
    { key: 'serviceApi', state: 'up' },
    { key: 'serviceMap', state: 'up' },
    { key: 'serviceNotify', state: 'up' },
];

const SupportPage = () => {
    const { t } = useLanguage();
    const [form, setForm] = useState({ name: '', email: '', topic: '', description: '' });
    const [ticket, setTicket] = useState(null);

    const stateChip = (state) => {
        const map = {
            up: { label: t('pages.support.statusOperational'), color: '#059669', bg: 'rgba(5, 150, 105, 0.1)' },
            degraded: { label: t('pages.support.statusDegraded'), color: '#D97706', bg: 'rgba(217, 119, 6, 0.1)' },
            down: { label: t('pages.support.statusDown'), color: '#DC2626', bg: 'rgba(220, 38, 38, 0.1)' },
        };
        const cfg = map[state];
        return <Chip size="small" label={cfg.label} sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 800 }} />;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Prototyp — lokalnie generujemy numer ticketu; produkcyjnie endpoint wsparcia.
        setTicket(Math.floor(10000 + Math.random() * 89999));
    };

    return (
        <InfoPageLayout
            icon={<SupportAgentOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.support.title')}
            subtitle={t('pages.support.subtitle')}
        >
            {/* Status serwerów */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 3 }}>
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                    <DnsOutlinedIcon sx={{ color: 'var(--accent-turquoise-hover)' }} />
                    <Typography variant="h6" fontWeight={800}>{t('pages.support.statusTitle')}</Typography>
                </Stack>
                <Grid container spacing={1.5}>
                    {SERVICES.map((s) => (
                        <Grid item xs={12} sm={6} key={s.key}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{
                                p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)',
                            }}>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <CheckCircleOutlineIcon sx={{ fontSize: 18, color: '#059669' }} />
                                    <Typography variant="body2" fontWeight={700}>{t(`pages.support.${s.key}`)}</Typography>
                                </Stack>
                                {stateChip(s.state)}
                            </Stack>
                        </Grid>
                    ))}
                </Grid>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                    {t('pages.support.responseTime')}
                </Typography>
            </Paper>

            {/* Formularz */}
            <Paper component="form" onSubmit={handleSubmit} sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 3 }}>
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                    <FormMailOutlinedIcon sx={{ color: 'var(--accent-turquoise-hover)' }} />
                    <Typography variant="h6" fontWeight={800}>{t('pages.support.formTitle')}</Typography>
                </Stack>
                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required label={t('pages.support.formName')} value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required type="email" label={t('pages.support.formEmail')} value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField fullWidth required label={t('pages.support.formTopic')} placeholder={t('pages.support.formTopicPlaceholder')}
                            value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField fullWidth required multiline minRows={4} label={t('pages.support.formDescription')}
                            placeholder={t('pages.support.formDescriptionPlaceholder')} value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    </Grid>
                </Grid>
                {ticket && (
                    <Alert severity="success" sx={{ mt: 2 }}>
                        {t('pages.support.formSuccess', { number: ticket })}
                    </Alert>
                )}
                <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    sx={{ mt: 2.5, bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', px: 4, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                >
                    {t('pages.support.formSubmit')}
                </Button>
            </Paper>

            {/* Dyżurny */}
            <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', bgcolor: 'var(--navy-deep)', color: '#fff' }}>
                <Typography variant="h6" fontWeight={800} sx={{ mb: 1.5 }}>{t('pages.support.dispatchTitle')}</Typography>
                <Stack divider={<Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />} spacing={1.5}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <PhoneOutlinedIcon sx={{ color: '#2DD4BF' }} />
                        <Box>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>{t('pages.support.dispatchPhone')}</Typography>
                            <Typography variant="body1" fontWeight={800}>+48 71 777 88 99</Typography>
                        </Box>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <MailOutlinedIcon sx={{ color: '#2DD4BF' }} />
                        <Box>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>{t('pages.support.dispatchEmail')}</Typography>
                            <Typography variant="body1" fontWeight={800}>wsparcie@aktywnyobywatel.pl</Typography>
                        </Box>
                    </Stack>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 2.5 }}>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>{t('pages.support.faqHint')}</Typography>
                    <Button component={RouterLink} to="/faq" size="small" sx={{ color: '#2DD4BF', fontWeight: 800, textTransform: 'none' }}>
                        {t('pages.support.faqCta')} →
                    </Button>
                </Stack>
            </Paper>
        </InfoPageLayout>
    );
};

export default SupportPage;
