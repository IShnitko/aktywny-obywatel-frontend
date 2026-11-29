// ReportPhoto.jsx — wspólny blok „zdjęcie zgłoszenia” używany na WSZYSTKICH
// kartach problemów i inicjatyw (karuzela na głównej, katalogi, popap mapy,
// statystyki). Rozwiązuje adres zdjęcia z wszystkich możliwych pól DTO:
// firstAttachmentId → /api/complaints/attachments/{id}/download,
// photoUrl / photos[0] / imageUrl / images[0] / attachments[0].
// Jeśli w bazie nie ma pliku — podmienia PRAWDZIWE otwarte fotografie
// Wikimedia Commons (CC BY-SA / CC0) zależne od kategorii, z atrybucją
// autora i licencją wyświetlaną jako delikatny badge w rogu zdjęcia
// (SVG-fotoplastyka zostaje jako awaryjny fallback, gdy Commons nieodpowieda).
import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { categoryRealPhoto } from '../../config/realPhotos';
import { categoryFallbackPhoto } from '../../config/categoryFallbackPhotos';
import { resolvePhotoUrl } from '../../utils/reportPhoto';

/** Badge atrybucji w rogu zdjęcia (np. „Fot. Wikimedia Commons (CC BY-SA 4.0) — Autor”). */
export const AttributionBadge = ({ text }) => (
    <Box sx={{
        position: 'absolute',
        left: 8,
        bottom: 8,
        maxWidth: 'calc(100% - 16px)',
        bgcolor: 'rgba(15, 23, 42, 0.62)',
        color: '#fff',
        px: 0.9,
        py: 0.25,
        borderRadius: '999px',
        backdropFilter: 'blur(3px)',
        pointerEvents: 'none',
        zIndex: 2,
    }}>
        <Typography sx={{
            fontSize: 10,
            fontWeight: 600,
            lineHeight: 1.35,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        }}>
            {text}
        </Typography>
    </Box>
);

/**
 * Blok zdjęcia karty.
 * @param report obiekt zgłoszenia (ComplaintResponseDto lub podobny)
 * @param height wysokość bloku (px lub css), domyślnie aspect-ratio 16/9
 * @param zoom efekt przybliżenia przy hoverze karty (group-hover:scale-105)
 * @param showAttribution pokazuj badge atrybucji na zdjęciach-zamiennikach
 */
const ReportPhoto = ({ report, height, zoom = true, borderRadius = 0, sx = {}, showAttribution = true }) => {
    const [failed, setFailed] = useState(false);
    const remote = resolvePhotoUrl(report);
    const real = remote ? null : categoryRealPhoto(report?.category ?? 'other');
    const usesRealPhoto = !remote && Boolean(real) && !failed;
    const src = remote ?? (usesRealPhoto ? real.url : categoryFallbackPhoto(report?.id ?? 0, report?.category ?? 'other'));

    // realne URL-e Commons mogą paść — wtedy schodzimy na SVG-fotoplastykę
    const handleErr = () => {
        if (usesRealPhoto) setFailed(true);
    };

    const attribution = usesRealPhoto && showAttribution ? real.attribution : null;

    return (
        <Box
            sx={{
                width: '100%',
                height: height ?? 'auto',
                aspectRatio: height ? undefined : '16 / 9',
                overflow: 'hidden',
                position: 'relative',
                bgcolor: '#E2E8F0',
                borderRadius,
                '& img': {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.35s ease',
                },
                ...(zoom ? {
                    '.group:hover &': { '& img': { transform: 'scale(1.05)' } },
                } : {}),
                ...sx,
            }}
        >
            <img
                src={src}
                alt={report?.title ?? ''}
                loading="lazy"
                onError={handleErr}
            />
            {attribution && <AttributionBadge text={attribution} />}
        </Box>
    );
};

export default ReportPhoto;
