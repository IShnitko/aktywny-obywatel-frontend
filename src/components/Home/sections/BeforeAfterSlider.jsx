import { useCallback, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

// Interaktywny porównywacz zdjęć "Było / Stało się".
// Obsługa: przeciąganie uchwytem (pointer events) oraz strzałki klawiatury.

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

const BeforeAfterSlider = ({ before, after, alt = '' }) => {
    const containerRef = useRef(null);
    const [position, setPosition] = useState(50);

    const updateFromClientX = useCallback((clientX) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0) return;
        const pct = ((clientX - rect.left) / rect.width) * 100;
        setPosition(clamp(pct, 0, 100));
    }, []);

    const handlePointerDown = (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
    };

    const handlePointerMove = (e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            updateFromClientX(e.clientX);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowLeft') setPosition((p) => clamp(p - 4, 0, 100));
        if (e.key === 'ArrowRight') setPosition((p) => clamp(p + 4, 0, 100));
    };

    return (
        <Box
            ref={containerRef}
            role="slider"
            tabIndex={0}
            aria-label="Porównanie zdjęć przed i po realizacji"
            aria-valuenow={Math.round(position)}
            aria-valuemin={0}
            aria-valuemax={100}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onKeyDown={handleKeyDown}
            sx={{
                position: 'relative',
                width: '100%',
                aspectRatio: '16 / 10',
                borderRadius: 'var(--radius-card)',
                overflow: 'hidden',
                cursor: 'ew-resize',
                userSelect: 'none',
                touchAction: 'none',
                outline: 'none',
                '&:focus-visible': {
                    boxShadow: '0 0 0 3px rgba(20, 184, 166, 0.5)',
                },
                '& img': {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    pointerEvents: 'none',
                },
            }}
        >
            {/* Zdjęcie "po" (spodnie) */}
            <Box
                component="img"
                src={after}
                alt={`${alt} — stan po realizacji`}
                draggable={false}
            />

            {/* Zdjęcie "przed" przycięte do lewej części */}
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    clipPath: `inset(0 ${100 - position}% 0 0)`,
                }}
            >
                <Box
                    component="img"
                    src={before}
                    alt={`${alt} — stan przed realizacją`}
                    draggable={false}
                />
            </Box>

            {/* Badges */}
            <Typography
                sx={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    bgcolor: 'var(--navy-deep)',
                    color: '#fff',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 999,
                    pointerEvents: 'none',
                }}
            >
                BYŁO
            </Typography>
            <Typography
                sx={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    bgcolor: 'var(--accent-turquoise)',
                    color: '#fff',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 999,
                    pointerEvents: 'none',
                }}
            >
                STAŁO SIĘ
            </Typography>

            {/* Uchwyt z liniami podziału */}
            <Box sx={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${position}%`,
                width: 3,
                bgcolor: '#FFFFFF',
                transform: 'translateX(-50%)',
                pointerEvents: 'none',
                boxShadow: '0 0 10px rgba(15, 23, 42, 0.35)',
            }}>
                <Box sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: '#FFFFFF',
                    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-navy)',
                }}>
                    <ChevronLeftIcon sx={{ fontSize: 18, mr: -0.5 }} />
                    <ChevronRightIcon sx={{ fontSize: 18, ml: -0.5 }} />
                </Box>
            </Box>
        </Box>
    );
};

export default BeforeAfterSlider;
