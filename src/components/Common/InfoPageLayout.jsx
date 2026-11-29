// InfoPageLayout.jsx — wspólny szkielet stron informacyjnych dokumentowych
// (regulamin, polityka prywatności, dla mediów, o aplikacji…): hero z ikoną,
// spis treści i sekcje treści z punktami.
import { Box, Container, Typography, Stack, Paper, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';

export const InfoSection = ({ title, items = [], paragraphs = [] }) => (
    <Paper sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', mb: 2.5 }}>
        <Typography variant="h6" fontWeight={800} sx={{ mb: 1.5, color: 'var(--text-primary)' }}>
            {title}
        </Typography>
        {paragraphs.map((p) => (
            <Typography key={p} variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.8, mb: 1, whiteSpace: 'pre-wrap' }}>
                {p}
            </Typography>
        ))}
        {items.length > 0 && (
            <List disablePadding dense>
                {items.map((item) => (
                    <ListItem key={item} sx={{ px: 0, alignItems: 'flex-start' }}>
                        <ListItemIcon sx={{ minWidth: 30, mt: 0.5 }}>
                            <Box sx={{
                                width: 7, height: 7, borderRadius: '50%',
                                bgcolor: 'var(--accent-turquoise)', mt: 0.9, ml: 1,
                            }} />
                        </ListItemIcon>
                        <ListItemText
                            primaryTypographyProps={{ variant: 'body2', sx: { color: 'text.secondary', lineHeight: 1.8 } }}
                            primary={item}
                        />
                    </ListItem>
                ))}
            </List>
        )}
    </Paper>
);

const InfoPageLayout = ({ icon, title, subtitle, children, heroSx = {} }) => (
    <Box>
        {/* Hero */}
        <Box sx={{
            background: 'linear-gradient(135deg, #0F766E 0%, #134E4A 55%, #1E3A8A 100%)',
            color: '#fff',
            py: { xs: 5, md: 7 },
            ...heroSx,
        }}>
            <Container maxWidth="md">
                <Stack direction="row" spacing={2} alignItems="center">
                    <Box sx={{
                        width: 56, height: 56, borderRadius: '16px', flexShrink: 0,
                        bgcolor: 'rgba(255,255,255,0.14)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backdropFilter: 'blur(8px)',
                    }}>
                        {icon}
                    </Box>
                    <Box>
                        <Typography variant="h3" fontWeight={800} sx={{ fontSize: { xs: '1.6rem', md: '2.1rem' }, letterSpacing: '-0.02em' }}>
                            {title}
                        </Typography>
                        <Typography variant="body1" sx={{ mt: 0.75, color: 'rgba(255,255,255,0.82)', lineHeight: 1.7, maxWidth: 640 }}>
                            {subtitle}
                        </Typography>
                    </Box>
                </Stack>
            </Container>
        </Box>

        {/* Treść */}
        <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
            {children}
        </Container>
    </Box>
);

export default InfoPageLayout;
