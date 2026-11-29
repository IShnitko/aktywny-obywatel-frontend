// AccessibilityDeclarationPage.jsx — Deklaracja dostępności cyfrowej serwisu
// (ustawa z 4 kwietnia 2019 r. o dostępności cyfrowej stron internetowych
// i aplikacji mobilnych podmiotów publicznych).
//
// Struktura dokumentu zawiera maszyny czytelne identyfikatory HTML wymagane
// polskim standardem deklaracji dostępności:
//   #a11y-podmiot           — podmiot zapewniający dostępność cyfrową
//   #a11y-url               — adres internetowy serwisu
//   #a11y-data-publikacja   — data publikacji serwisu
//   #a11y-data-aktualizacja — data ostatniej aktualizacji serwisu
//   #a11y-status            — status zgodności z WCAG 2.1 AA
//   #a11y-oswiadczenie      — treść oświadczenia (sposób i podstawa sporządzenia)
//   #a11y-data-sporzadzenie — data sporządzenia oświadczenia
//   #a11y-kontakt           — kontakt w sprawach dostępności
//   #a11y-procedura         — procedura „bez barier”
//   #a11y-architektura      — dostępność architektoniczna siedziby operatora
//
// Dane operatora i kontaktu pochodzą z publicznego white-label konfigu
// (src/config/portalConfig.js) — wdrożenie pod inną marką nie wymaga zmian
// w treści strony.
import { Box, Container, Typography, Stack, Paper, List, ListItem, ListItemIcon, ListItemText, Link, Divider, SvgIcon } from '@mui/material';
import AccessibilityNewOutlinedIcon from '@mui/icons-material/AccessibilityNewOutlined';
import { useLanguage } from '../i18n/LanguageContext';
import { portalConfig } from '../config/portalConfig';

// ISO 8601 (z konfigu) → format czytelny dla człowieka (dd.mm.rrrr), deterministycznie
const formatDate = (iso) => {
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
};

// Prosty znak dostępności (symbol dostępu) — inline SVG, bez zewnętrznych zasobów
const AccessSymbol = () => (
    <SvgIcon sx={{ fontSize: 34 }} aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="6.6" r="1.9" fill="currentColor" />
        <path d="M5.8 9.2h12.4v1.9h-4.6l.3 3.3 1.8 4.6-1.8.7-1.9-4.7-1.9 4.7-1.8-.7 1.8-4.6.3-3.3H5.8z" fill="currentColor" />
    </SvgIcon>
);

const DECL_ITEMS = [
    {
        id: 'a11y-podmiot',
        labelKey: 'a11y.decl.podmiot',
        // Dane z white-label konfigu
        render: () => (
            <>
                <Typography component="strong" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                    {portalConfig.operator.name}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                    {portalConfig.operator.address}
                </Typography>
            </>
        ),
    },
    {
        id: 'a11y-url',
        labelKey: 'a11y.decl.url',
        render: () => (
            <Link href={portalConfig.url} underline="hover" sx={{ wordBreak: 'break-all', fontWeight: 600 }}>
                {portalConfig.url}
            </Link>
        ),
    },
    { id: 'a11y-data-publikacja', labelKey: 'a11y.decl.dataPublikacja', render: () => formatDate(portalConfig.a11y.published) },
    { id: 'a11y-data-aktualizacja', labelKey: 'a11y.decl.dataAktualizacja', render: () => formatDate(portalConfig.a11y.updated) },
    {
        id: 'a11y-status',
        labelKey: 'a11y.decl.status',
        render: (t) => (
            <>
                <Typography component="strong" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                    {t('a11y.decl.statusValue')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1, lineHeight: 1.8 }}>
                    {t('a11y.decl.statusDetails')}
                </Typography>
                <List disablePadding dense sx={{ mt: 1 }}>
                    {[t('a11y.decl.statusItem1'), t('a11y.decl.statusItem2')].map((item) => (
                        <ListItem key={item} sx={{ px: 0, alignItems: 'flex-start' }}>
                            <ListItemIcon sx={{ minWidth: 30, mt: 0.5 }}>
                                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'var(--accent-turquoise)', mt: 0.9, ml: 1 }} />
                            </ListItemIcon>
                            <ListItemText primaryTypographyProps={{ variant: 'body2', sx: { color: 'var(--text-secondary)', lineHeight: 1.8 } }} primary={item} />
                        </ListItem>
                    ))}
                </List>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 1, lineHeight: 1.8, fontWeight: 600 }}>
                    {t('a11y.decl.statusAlternatives')}
                </Typography>
            </>
        ),
    },
    {
        id: 'a11y-oswiadczenie',
        labelKey: 'a11y.decl.oswiadczenie',
        render: (t) => (
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                {t('a11y.decl.oswiadczenieText')}
            </Typography>
        ),
    },
    { id: 'a11y-data-sporzadzenie', labelKey: 'a11y.decl.dataSporzadzenie', render: (t) => `${formatDate(portalConfig.a11y.statementDate)} — ${t('a11y.decl.metoda')}` },
    {
        id: 'a11y-kontakt',
        labelKey: 'a11y.decl.kontakt',
        render: (t) => (
            <>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8, mb: 1 }}>
                    {t('a11y.decl.kontaktIntro')}
                </Typography>
                <Stack spacing={0.5} sx={{ mb: 1.5 }}>
                    <Link href={`mailto:${portalConfig.contact.email}`} underline="hover" sx={{ fontWeight: 600 }}>
                        {portalConfig.contact.email}
                    </Link>
                    <Link href={`tel:${portalConfig.contact.phone.replaceAll(' ', '')}`} underline="hover" sx={{ fontWeight: 600 }}>
                        {portalConfig.contact.phone}
                    </Link>
                </Stack>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                    {t('a11y.decl.kontaktAplikacja', { date: formatDate(portalConfig.a11y.updated) })}
                </Typography>
            </>
        ),
    },
    {
        id: 'a11y-procedura',
        labelKey: 'a11y.decl.procedura',
        render: (t) => (
            <>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8, mb: 1.5 }}>
                    {t('a11y.decl.proceduraText')}
                </Typography>
                <List disablePadding dense>
                    {t('a11y.decl.proceduraSteps').map((item) => (
                        <ListItem key={item} sx={{ px: 0, alignItems: 'flex-start' }}>
                            <ListItemIcon sx={{ minWidth: 30, mt: 0.5 }}>
                                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'var(--accent-turquoise)', mt: 0.9, ml: 1 }} />
                            </ListItemIcon>
                            <ListItemText primaryTypographyProps={{ variant: 'body2', sx: { color: 'var(--text-secondary)', lineHeight: 1.8 } }} primary={item} />
                        </ListItem>
                    ))}
                </List>
            </>
        ),
    },
    {
        id: 'a11y-architektura',
        labelKey: 'a11y.decl.architektura',
        render: (t) => (
            <>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8, mb: 1.5 }}>
                    {t('a11y.decl.architekturaIntro')} {portalConfig.operator.address}
                </Typography>
                <List disablePadding dense>
                    {t('a11y.decl.architekturaItems').map((item) => (
                        <ListItem key={item} sx={{ px: 0, alignItems: 'flex-start' }}>
                            <ListItemIcon sx={{ minWidth: 30, mt: 0.5 }}>
                                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'var(--accent-turquoise)', mt: 0.9, ml: 1 }} />
                            </ListItemIcon>
                            <ListItemText primaryTypographyProps={{ variant: 'body2', sx: { color: 'var(--text-secondary)', lineHeight: 1.8 } }} primary={item} />
                        </ListItem>
                    ))}
                </List>
            </>
        ),
    },
];

const AccessibilityDeclarationPage = () => {
    const { t } = useLanguage();

    return (
        <Box>
            {/* Hero */}
            <Box sx={{
                background: 'linear-gradient(135deg, #0F766E 0%, #134E4A 55%, #1E3A8A 100%)',
                color: '#fff',
                py: { xs: 5, md: 7 },
            }}>
                <Container maxWidth="md">
                    <Stack direction="row" spacing={2} alignItems="center">
                        <Box sx={{
                            width: 56, height: 56, borderRadius: '16px', flexShrink: 0,
                            bgcolor: 'rgba(255,255,255,0.14)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            backdropFilter: 'blur(8px)',
                        }}>
                            <AccessibilityNewOutlinedIcon sx={{ fontSize: 30 }} />
                        </Box>
                        <Box>
                            {/* Jeden h1 na stronie — sekcje poniżej to h2 */}
                            <Typography component="h1" variant="h3" fontWeight={800} sx={{ fontSize: { xs: '1.6rem', md: '2.1rem' }, letterSpacing: '-0.02em' }}>
                                {t('a11y.decl.title')}
                            </Typography>
                            <Typography variant="body1" sx={{ mt: 0.75, color: 'rgba(255,255,255,0.82)', lineHeight: 1.7, maxWidth: 640 }}>
                                {t('a11y.decl.subtitle', { name: portalConfig.name })}
                            </Typography>
                        </Box>
                    </Stack>
                </Container>
            </Box>

            {/* Treść deklaracji */}
            <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
                {/* Symbol dostępności cyfrowej — element uzupełniający, ukryty dla AT */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, color: 'var(--text-navy)' }}>
                    <AccessSymbol />
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                        {t('a11y.decl.symbolHint')}
                    </Typography>
                </Box>

                <Paper sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 2.5 }}>
                    {/* Lista definicji — semantyczna i maszyny czytelna (id na <dd>) */}
                    <Box
                        component="dl"
                        sx={{ m: 0, display: 'flex', flexDirection: 'column', gap: 2.5 }}
                    >
                        {DECL_ITEMS.map((item) => (
                            <Box key={item.id} sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 0.5, sm: 3 } }}>
                                <Typography
                                    component="dt"
                                    id={item.id}
                                    sx={{
                                        width: { sm: 260 },
                                        flexShrink: 0,
                                        fontWeight: 800,
                                        color: 'var(--text-navy)',
                                        fontSize: '0.9rem',
                                        lineHeight: 1.5,
                                    }}
                                >
                                    {t(item.labelKey)}
                                </Typography>
                                <Typography
                                    component="dd"
                                    aria-labelledby={item.id}
                                    sx={{ m: 0, flex: 1, color: 'var(--text-secondary)', fontSize: '0.925rem', lineHeight: 1.8 }}
                                >
                                    {item.render(t)}
                                </Typography>
                            </Box>
                        ))}
                    </Box>
                </Paper>

                {/* Skarga do organu nadzoru */}
                <Paper sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 2.5 }}>
                    <Typography component="h2" variant="h6" fontWeight={800} sx={{ mb: 1.5, color: 'var(--text-primary)' }}>
                        {t('a11y.decl.appealTitle')}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                        {t('a11y.decl.appealText')}
                    </Typography>
                </Paper>

                <Divider sx={{ mb: 2 }} />
                <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', textAlign: 'right' }}>
                    {t('a11y.decl.footerNote', { date: formatDate(portalConfig.a11y.updated) })}
                </Typography>
            </Container>
        </Box>
    );
};

export default AccessibilityDeclarationPage;
