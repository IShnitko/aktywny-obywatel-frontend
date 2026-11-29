import { Box, Typography, Stack } from '@mui/material';

// Wspólny nagłówek sekcji landing page'a: eyebrow (mała etykieta), tytuł,
// opis i opcjonalna akcja po prawej stronie (np. link "Wszystkie tematy").

const SectionHeading = ({ eyebrow, title, description, action, align = 'center' }) => {
    const centered = align === 'center';

    return (
        <Stack
            direction={{ xs: 'column', sm: centered ? 'column' : 'row' }}
            alignItems={{ xs: centered ? 'center' : 'flex-start', sm: centered ? 'center' : 'flex-end' }}
            justifyContent={centered ? 'center' : 'space-between'}
            spacing={1.5}
            sx={{ mb: { xs: 4, md: 5 } }}
        >
            <Box sx={{ textAlign: centered ? 'center' : 'left', maxWidth: centered ? 680 : 'none' }}>
                {eyebrow && (
                    <Typography
                        variant="caption"
                        sx={{
                            display: 'inline-block',
                            bgcolor: 'var(--accent-soft)',
                            color: 'var(--accent-turquoise-hover)',
                            fontWeight: 800,
                            letterSpacing: '0.16em',
                            px: 1.75,
                            py: 0.75,
                            borderRadius: 999,
                            mb: 1.5,
                        }}
                    >
                        {eyebrow}
                    </Typography>
                )}
                <Typography
                    variant="h2"
                    sx={{
                        color: 'var(--text-primary)',
                        fontWeight: 800,
                        fontSize: { xs: '1.65rem', md: '2.1rem' },
                        position: 'relative',
                        pb: centered ? 2 : 0,
                    }}
                >
                    {title}
                    {centered && (
                        <Box sx={{
                            position: 'absolute',
                            bottom: 0,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: 72,
                            height: 4,
                            borderRadius: 999,
                            background: 'linear-gradient(90deg, #14B8A6, #2DD4BF)',
                        }} />
                    )}
                </Typography>
                {description && (
                    <Typography sx={{ color: 'var(--text-secondary)', mt: centered ? 2 : 1, fontSize: '1rem', lineHeight: 1.7 }}>
                        {description}
                    </Typography>
                )}
            </Box>
            {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
    );
};

export default SectionHeading;
