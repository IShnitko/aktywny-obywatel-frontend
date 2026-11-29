// FaqPage.jsx — Często zadawane pytania (/faq): interaktywny akordeon 10 pytań.
import { useState } from 'react';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import {
    Accordion, AccordionSummary, AccordionDetails, Typography, Box, Stack, Button,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Link as RouterLink } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import InfoPageLayout from '../components/Common/InfoPageLayout';

const FAQ_COUNT = 10;

const FaqPage = () => {
    const { t } = useLanguage();
    const [open, setOpen] = useState(0);

    const items = Array.from({ length: FAQ_COUNT }, (_, i) => ({
        q: t(`pages.faq.items.q${i + 1}`),
        a: t(`pages.faq.items.a${i + 1}`),
    }));

    return (
        <InfoPageLayout
            icon={<HelpOutlineOutlinedIcon sx={{ fontSize: 30, color: '#fff' }} />}
            title={t('pages.faq.title')}
            subtitle={t('pages.faq.subtitle')}
        >
            <Box sx={{ mb: 3 }}>
                {items.map((item, i) => (
                    <Accordion
                        key={i}
                        expanded={open === i}
                        onChange={(_, isExpanded) => setOpen(isExpanded ? i : false)}
                        sx={{
                            borderRadius: '14px !important',
                            border: '1px solid rgba(15, 23, 42, 0.07)',
                            mb: 1.25,
                            boxShadow: open === i ? 'var(--shadow-card-hover)' : 'none',
                            overflow: 'hidden',
                            '&:before': { display: 'none' },
                        }}
                    >
                        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ fontWeight: 700 }}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                                <Box sx={{
                                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                                    bgcolor: 'rgba(20, 184, 166, 0.12)', color: 'var(--accent-turquoise-hover)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.78rem', fontWeight: 800,
                                }}>
                                    {i + 1}
                                </Box>
                                <Typography variant="body1" fontWeight={700} sx={{ color: 'var(--text-primary)' }}>
                                    {item.q}
                                </Typography>
                            </Stack>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.85 }}>
                                {item.a}
                            </Typography>
                        </AccordionDetails>
                    </Accordion>
                ))}
            </Box>

            <Button
                component={RouterLink}
                to="/wsparcie"
                variant="outlined"
                sx={{ borderColor: 'var(--accent-turquoise)', color: 'var(--accent-turquoise-hover)', fontWeight: 700, textTransform: 'none' }}
            >
                {t('pages.support.title')} →
            </Button>
        </InfoPageLayout>
    );
};

export default FaqPage;
