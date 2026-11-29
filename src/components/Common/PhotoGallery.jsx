// PhotoGallery.jsx — oprawiona galeria zdjęć zgłoszenia z płynnym
// przełączaniem klatek fade-in / fade-out (lekkie scale + przesunięcie
// w kierunku nawigacji), strzałkami ← / →, licznikiem „1 / N” oraz
// delikatną plakietką atrybutu autora/licencji na dole kadru.
// Używana na karcie zgłoszenia dla załączników z bazy danych.
import { useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const TRANSITION_MS = 280;

/**
 * @param photos  [{ src, attribution? }] — kolejne klatki galerii
 * @param height  wysokość kadru (px lub css), domyślnie aspect-ratio 16/9
 * @param onImageClick  opcjonalny callback (src) — otwarcie podglądu pełnoekranowego
 */
const PhotoGallery = ({ photos = [], height, onImageClick }) => {
    const count = photos.length;
    const [rawIndex, setIndex] = useState(0);
    // Kierunek nawigacji steruje stroną przesunięcia wchodzącej klatki
    const [dir, setDir] = useState(0); // 1 → następne, -1 → poprzednie, 0 → pierwszy kadr

    if (count === 0) return null;

    // Indeks zabezpieczony na wypadek zmniejszenia listy zdjęć (bez efektu)
    const index = Math.min(rawIndex, count - 1);

    const go = (delta) => {
        if (count < 2) return;
        setDir(delta);
        setIndex((i) => (Math.min(i, count - 1) + delta + count) % count);
    };

    const active = photos[index];
    const activeAttribution = active?.attribution || null;

    // Przesunięcie wchodzącej/wychodzącej klatki (px) — subtelny „parallax”
    const shift = 18;

    return (
        <Box sx={{
            position: 'relative',
            width: '100%',
            height: height ?? undefined,
            aspectRatio: height ? undefined : '16 / 9',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid rgba(20, 184, 166, 0.45)', // border-teal-100/80 w systemie MUI
            bgcolor: 'rgba(15, 23, 42, 0.05)',
            boxShadow: 'var(--shadow-card)',
        }}>
            {/* Klatki nałożone jedna na drugą — fade-in / fade-out */}
            {photos.map((p, i) => {
                const isActive = i === index;
                // Klatka ukrywana „w stronę nawigacji”, wchodząca z przeciwnej
                const offset = isActive ? 0 : (dir >= 0 ? -shift : shift);
                return (
                    <Box
                        key={`${p.src}-${i}`}
                        component="img"
                        src={p.src}
                        alt={p.alt || `Zdjęcie ${i + 1}`}
                        loading="lazy"
                        onClick={onImageClick ? () => onImageClick(p.src) : undefined}
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            cursor: onImageClick ? 'zoom-in' : 'default',
                            opacity: isActive ? 1 : 0,
                            transform: `scale(${isActive ? 1 : 1.04}) translateX(${offset}px)`,
                            transition: `opacity ${TRANSITION_MS}ms ease, transform ${TRANSITION_MS}ms ease`,
                            willChange: 'opacity, transform',
                        }}
                    />
                );
            })}

            {/* Strzałki nawigacji */}
            {count > 1 && (
                <>
                    <IconButton
                        aria-label="Poprzednie zdjęcie"
                        onClick={() => go(-1)}
                        size="small"
                        sx={{
                            position: 'absolute',
                            left: 8,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            bgcolor: 'rgba(255, 255, 255, 0.85)',
                            color: 'var(--text-primary)',
                            backdropFilter: 'blur(4px)',
                            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.18)',
                            transition: 'background-color 0.2s ease, transform 0.2s ease',
                            '&:hover': {
                                bgcolor: '#ffffff',
                                transform: 'translateY(-50%) scale(1.08)',
                            },
                        }}
                    >
                        <ChevronLeftIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                        aria-label="Następne zdjęcie"
                        onClick={() => go(1)}
                        size="small"
                        sx={{
                            position: 'absolute',
                            right: 8,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            bgcolor: 'rgba(255, 255, 255, 0.85)',
                            color: 'var(--text-primary)',
                            backdropFilter: 'blur(4px)',
                            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.18)',
                            transition: 'background-color 0.2s ease, transform 0.2s ease',
                            '&:hover': {
                                bgcolor: '#ffffff',
                                transform: 'translateY(-50%) scale(1.08)',
                            },
                        }}
                    >
                        <ChevronRightIcon fontSize="small" />
                    </IconButton>

                    {/* Licznik „1 / N” */}
                    <Box sx={{
                        position: 'absolute',
                        right: 10,
                        top: 10,
                        bgcolor: 'rgba(15, 23, 42, 0.62)',
                        color: '#fff',
                        px: 1.1,
                        py: 0.2,
                        borderRadius: '999px',
                        backdropFilter: 'blur(3px)',
                        pointerEvents: 'none',
                    }}>
                        <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em' }}>
                            {index + 1} / {count}
                        </Typography>
                    </Box>
                </>
            )}

            {/* Plakietka atrybutu autora/licencji — tylko gdy zdjęcie jej wymaga */}
            {activeAttribution && (
                <Box sx={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    px: 1.5,
                    py: 0.5,
                    pt: 2.5,
                    background: 'linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.55) 100%)',
                    pointerEvents: 'none',
                }}>
                    <Typography sx={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: 'rgba(255, 255, 255, 0.92)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}>
                        {activeAttribution}
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default PhotoGallery;
