import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography, Stack, Divider, Button, Container, Link } from '@mui/material';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { useLanguage } from '../../i18n/LanguageContext';
import CityLogo from '../Common/CityLogo';

// Stopka portalu — granatowa, czterokolumnowa, bez social mediów
// i bez linków do sklepów z aplikacjami (zgodnie z wytycznymi projektu).
// Wszystkie pozycje „Wsparcie i dokumenty” prowadzą do osobnych, pełnych stron.

const FooterColumn = ({ title, links }) => (
    <Box>
        <Typography sx={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.9rem', mb: 2, letterSpacing: '0.04em' }}>
            {title}
        </Typography>
        <Stack spacing={1.25}>
            {links.map((link) => (
                <Link
                    key={link.label}
                    component={RouterLink}
                    to={link.to}
                    sx={{
                        color: 'rgba(255, 255, 255, 0.68)',
                        fontSize: '0.85rem',
                        lineHeight: 1.4,
                        textDecoration: 'none',
                        transition: 'color 0.15s ease',
                        '&:hover': { color: '#2DD4BF' },
                    }}
                >
                    {link.label}
                </Link>
            ))}
        </Stack>
    </Box>
);

const Footer = ({ onErrorClick }) => {
    const { t } = useLanguage();

    const NAV_LINKS = [
        { label: t('footer.links.map'), to: '/mapa' },
        { label: t('footer.links.topics'), to: '/#tematy' },
        { label: t('footer.links.voting'), to: '/#ocena-pomyslow' },
        { label: t('footer.links.results'), to: '/#wyniki' },
        { label: t('footer.links.news'), to: '/#aktualnosci' },
    ];

    const SUPPORT_LINKS = [
        { label: t('footer.links.support'), to: '/wsparcie' },
        { label: t('footer.links.regulamin'), to: '/regulamin' },
        { label: t('footer.links.privacy'), to: '/polityka-prywatnosci' },
        { label: t('footer.links.accessibility'), to: '/deklaracja-dostepnosci' },
        { label: t('footer.links.faq'), to: '/faq' },
        { label: t('footer.links.media'), to: '/dla-mediow' },
    ];

    return (
        <Box component="footer" sx={{ bgcolor: 'var(--navy-deep)', color: '#FFFFFF', mt: 'auto' }}>
            <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                    gap: { xs: 4, md: 5 },
                }}>
                    {/* Kolumna 1: O portalu */}
                    <Box>
                        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
                            <CityLogo size={40} light />
                        </Stack>
                        <Typography sx={{ color: 'rgba(255, 255, 255, 0.68)', fontSize: '0.85rem', lineHeight: 1.7 }}>
                            {t('footer.aboutText')}
                        </Typography>
                    </Box>

                    {/* Kolumna 2: Nawigacja */}
                    <FooterColumn title={t('footer.navigation')} links={NAV_LINKS} />

                    {/* Kolumna 3: Wsparcie i dokumenty */}
                    <FooterColumn title={t('footer.supportDocs')} links={SUPPORT_LINKS} />

                    {/* Kolumna 4: Opinia */}
                    <Box>
                        <Typography sx={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.9rem', mb: 2, letterSpacing: '0.04em' }}>
                            {t('footer.feedback')}
                        </Typography>
                        <Typography sx={{ color: 'rgba(255, 255, 255, 0.68)', fontSize: '0.85rem', lineHeight: 1.7, mb: 2 }}>
                            {t('footer.errorHint')}{' '}
                            <Box
                                component="code"
                                onClick={onErrorClick}
                                sx={{
                                    color: '#2DD4BF', fontWeight: 700, cursor: 'pointer',
                                    px: 0.75, py: 0.25, borderRadius: '6px',
                                    bgcolor: 'rgba(45, 212, 191, 0.12)',
                                    border: '1px solid rgba(45, 212, 191, 0.35)',
                                    '&:hover': { bgcolor: 'rgba(45, 212, 191, 0.22)' },
                                }}
                            >
                                Ctrl+Enter
                            </Box>
                        </Typography>
                        <Button
                            variant="outlined"
                            onClick={onErrorClick}
                            startIcon={<ErrorOutlineOutlinedIcon />}
                            sx={{
                                mb: 1.5,
                                borderColor: 'rgba(45, 212, 191, 0.6)',
                                color: '#2DD4BF',
                                fontWeight: 700,
                                textTransform: 'none',
                                '&:hover': {
                                    borderColor: '#2DD4BF',
                                    bgcolor: 'rgba(45, 212, 191, 0.08)',
                                },
                            }}
                        >
                            {t('errorReport.fab')}
                        </Button>
                        <Button
                            variant="outlined"
                            href="mailto:redakcja@aktywnyobywatel.pl"
                            sx={{
                                borderColor: 'rgba(45, 212, 191, 0.6)',
                                color: '#2DD4BF',
                                fontWeight: 700,
                                textTransform: 'none',
                                '&:hover': {
                                    borderColor: '#2DD4BF',
                                    bgcolor: 'rgba(45, 212, 191, 0.08)',
                                },
                            }}
                        >
                            {t('footer.contactEditorial')}
                        </Button>
                    </Box>
                </Box>
            </Container>

            <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.12)' }} />

            {/* Dolna belka — licencja i copyright */}
            <Container maxWidth="lg">
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ py: 2.5 }}
                >
                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.75rem' }}>
                        {t('footer.license')}
                    </Typography>
                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.75rem' }}>
                        {t('footer.copyright')}
                    </Typography>
                </Stack>
            </Container>

            {/* Przycisk powrotu na górę */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', px: 3, pb: 2 }}>
                <Button
                    aria-label={t('footer.backToTop')}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    sx={{
                        minWidth: 0,
                        bgcolor: 'rgba(45, 212, 191, 0.15)',
                        color: '#2DD4BF',
                        borderRadius: '10px',
                        p: 1,
                        '&:hover': { bgcolor: 'rgba(45, 212, 191, 0.25)' },
                    }}
                >
                    <KeyboardArrowUpIcon />
                </Button>
            </Box>
        </Box>
    );
};

export default Footer;
