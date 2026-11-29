import { Box, Typography } from '@mui/material';
import WhatshotIcon from '@mui/icons-material/Whatshot';

/**
 * Pulsujący czerwony badge „PILNE” — wspólny dla kart zgłoszeń,
 * strony szczegółów i list. Rozmiar: 'small' (karty) | 'large' (strona zgłoszenia).
 */
const UrgentBadge = ({ size = 'small', votes }) => {
    const large = size === 'large';
    return (
        <Box
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: large ? 0.75 : 0.5,
                bgcolor: '#EF4444',
                color: '#fff',
                borderRadius: 999,
                px: large ? 1.5 : 1,
                py: large ? 0.6 : 0.25,
                animation: 'urgentPulse 1.8s ease-in-out infinite',
                boxShadow: '0 4px 14px -4px rgba(239, 68, 68, 0.6)',
            }}
        >
            <WhatshotIcon sx={{ fontSize: large ? 20 : 13 }} />
            <Typography
                sx={{
                    fontWeight: 800,
                    fontSize: large ? '0.85rem' : '0.65rem',
                    letterSpacing: '0.04em',
                    lineHeight: 1,
                }}
            >
                PILNE
            </Typography>
            {votes != null && votes > 0 && (
                <Typography sx={{ fontWeight: 700, fontSize: large ? '0.75rem' : '0.6rem', opacity: 0.9, lineHeight: 1 }}>
                    ×{votes}
                </Typography>
            )}
        </Box>
    );
};

export default UrgentBadge;
