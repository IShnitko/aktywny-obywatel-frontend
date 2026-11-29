import { useRef, useState, useEffect } from 'react';
import {
    Box, Stack, Typography, TextField, Button, IconButton, Alert,
    LinearProgress,
} from '@mui/material';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { DESCRIPTION_MAX, PHOTO_LIMITS, validateNewPhotos, descriptionSchema } from '../../utils/reportSchemas';

const StepDetails = ({ title, description, photos, urgent, onChange }) => {
    const inputRef = useRef(null);
    const [uploadErrors, setUploadErrors] = useState([]);
    const [descError, setDescError] = useState(null);
    const [previews, setPreviews] = useState([]);
    const [dragOver, setDragOver] = useState(false);

    const photoMissing = !photos || photos.length === 0;

    useEffect(() => {
        const urls = photos.map((p) => ({
            url: p instanceof File ? URL.createObjectURL(p) : p.url,
            name: p instanceof File ? p.name : p.name ?? 'zdjecie',
            size: p instanceof File ? p.size : p.size ?? 0,
        }));
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreviews(urls);
        return () => {
            urls.forEach((u) => {
                if (u.url?.startsWith('blob:')) URL.revokeObjectURL(u.url);
            });
        };
    }, [photos]);

    const acceptFiles = (incoming) => {
        const files = Array.from(incoming ?? []);
        if (files.length === 0) return;
        const { accepted, errors } = validateNewPhotos(photos, files);
        setUploadErrors(errors);
        if (accepted.length > 0) {
            onChange({ photos: [...photos, ...accepted] });
        }
        if (inputRef.current) inputRef.current.value = '';
    };

    const handleFiles = (e) => acceptFiles(e.target.files);

    // Drag & drop zdjęć — obsługa przeciągania plików na strefę
    const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
    const onDragLeave = () => setDragOver(false);
    const onDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        acceptFiles(e.dataTransfer?.files);
    };

    const removePhoto = (idx) => {
        const next = photos.filter((_, i) => i !== idx);
        onChange({ photos: next });
        setUploadErrors([]);
    };

    const onDescChange = (e) => {
        const value = e.target.value.slice(0, DESCRIPTION_MAX);
        onChange({ description: value });
        if (value.trim().length === 0) {
            setDescError(null);
        } else {
            const result = descriptionSchema.safeParse(value);
            setDescError(result.success ? null : result.error.issues[0].message);
        }
    };

    const remaining = DESCRIPTION_MAX - description.length;

    const isForcedUrgent = /pilne/i.test(description || '') || /pilne/i.test(title || '');
    const effectiveUrgent = urgent || isForcedUrgent;

    return (
        <Stack spacing={3}>
            <Box>
                <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Opis problemu
                </Typography>
                <TextField
                    multiline
                    minRows={4}
                    maxRows={10}
                    fullWidth
                    value={description}
                    onChange={onDescChange}
                    placeholder="Opisz problem: co się dzieje, od kiedy, jakie są ewentualne zagrożenia…"
                    error={Boolean(descError)}
                    helperText={
                        descError ??
                        `${description.length}/${DESCRIPTION_MAX} znaków`
                    }
                    inputProps={{ maxLength: DESCRIPTION_MAX }}
                />
                <LinearProgress
                    variant="determinate"
                    value={(description.length / DESCRIPTION_MAX) * 100}
                    sx={{
                        mt: 0.5,
                        height: 3,
                        borderRadius: 2,
                        '& .MuiLinearProgress-bar': {
                            bgcolor: remaining < 100 ? 'warning.main' : 'primary.main',
                        },
                    }}
                />
                <Button
                    variant={effectiveUrgent ? "contained" : "outlined"}
                    color="error"
                    onClick={() => {
                        if (!isForcedUrgent) {
                            onChange({ urgent: !effectiveUrgent });
                        }
                    }}
                    startIcon={<PriorityHighIcon />}
                    sx={{ mt: 2, borderRadius: 2, py: 1.5, fontWeight: 'bold' }}
                    fullWidth
                    disableElevation
                >
                    {effectiveUrgent ? 'Zgłoszenie oznaczone jako pilne' : 'Oznacz jako pilne'}
                </Button>
                {effectiveUrgent && (
                    <Alert severity="error" sx={{ mt: 1.5, borderRadius: 2, '& .MuiAlert-message': { width: '100%' } }}>
                        <strong>Uwaga!</strong> Aplikacja nie służy do zgłaszania nagłych wypadków.
                        W przypadku bezpośredniego zagrożenia życia lub zdrowia natychmiast zadzwoń pod numer alarmowy{' '}
                        <a href="tel:112" style={{ fontWeight: 'bold', color: 'inherit', textDecoration: 'underline' }}>112</a>.
                    </Alert>
                )}
            </Box>

            <Box>
                <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Zdjęcie dokumentujące problem <Box component="span" sx={{ color: 'error.main' }}>*</Box>
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                    Maksymalnie {PHOTO_LIMITS.MAX_COUNT} zdjęcia, do 10 MB każde. Formaty: {PHOTO_LIMITS.ALLOWED_LABEL}.
                </Typography>

                {/* Brak zdjęcia = jasny błąd walidacji */}
                {photoMissing && (
                    <Alert
                        severity="error"
                        sx={{ mb: 1.5, borderRadius: 2, fontWeight: 600 }}
                        icon={<AddPhotoAlternateOutlinedIcon />}
                    >
                        Dodanie zdjęcia dokumentującego problem jest obowiązkowe!
                    </Alert>
                )}

                <input
                    ref={inputRef}
                    type="file"
                    accept={PHOTO_LIMITS.ALLOWED_TYPES.join(',')}
                    multiple
                    hidden
                    onChange={handleFiles}
                />

                {/* Strefa Drag & Drop z podglądem */}
                <Box
                    onClick={() => inputRef.current?.click()}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    role="button"
                    tabIndex={0}
                    aria-label="Dodaj zdjęcie zgłoszenia"
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
                    sx={{
                        borderRadius: '16px',
                        border: '2px dashed',
                        borderColor: dragOver ? 'primary.main' : (photoMissing ? 'error.light' : 'divider'),
                        bgcolor: dragOver ? 'rgba(91, 95, 237, 0.06)' : (photoMissing ? 'rgba(229, 57, 53, 0.04)' : 'rgba(20, 184, 166, 0.04)'),
                        p: { xs: 2.5, sm: 3.5 },
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        mb: photos.length > 0 ? 2 : 0,
                        '&:hover': {
                            borderColor: 'primary.main',
                            bgcolor: 'rgba(91, 95, 237, 0.04)',
                        },
                    }}
                >
                    <CloudUploadOutlinedIcon sx={{ fontSize: 42, color: dragOver ? 'primary.main' : 'text.secondary', mb: 1 }} />
                    <Typography sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        Przeciągnij zdjęcie lub kliknij, aby dodać
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Pokaż, gdzie jest problem — dobre zdjęcie przyspiesza naprawę
                    </Typography>
                </Box>

                {/* Miniatury dodanych zdjęć */}
                {photos.length > 0 && (
                    <Box sx={{ display: 'flex', gap: 2, width: '100%', flexWrap: 'wrap' }}>
                        {previews.map((p, idx) => (
                            <Box
                                key={idx}
                                sx={{
                                    flex: '1 1 120px',
                                    maxWidth: 200,
                                    aspectRatio: '1 / 1',
                                    position: 'relative',
                                    borderRadius: 2,
                                    overflow: 'hidden',
                                    backgroundImage: `url(${p.url})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    bgcolor: 'grey.100',
                                }}
                            >
                                <IconButton
                                    size="small"
                                    onClick={(e) => { e.stopPropagation(); removePhoto(idx); }}
                                    sx={{
                                        position: 'absolute',
                                        top: 8, right: 8,
                                        bgcolor: 'rgba(255,255,255,0.9)',
                                        '&:hover': { bgcolor: 'white' },
                                        boxShadow: 1,
                                    }}
                                    aria-label={`Usuń zdjęcie ${idx + 1}`}
                                >
                                    <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                                <Box sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, bgcolor: 'rgba(0,0,0,0.6)', p: 0.5 }}>
                                    <Typography variant="caption" color="white" noWrap display="block" sx={{ textAlign: 'center' }}>
                                        {p.name}
                                    </Typography>
                                </Box>
                            </Box>
                        ))}
                        {/* Kafelek „dodaj kolejne” */}
                        {photos.length < PHOTO_LIMITS.MAX_COUNT && (
                            <Button
                                onClick={() => inputRef.current?.click()}
                                variant="outlined"
                                sx={{
                                    flex: '1 1 120px',
                                    maxWidth: 200,
                                    aspectRatio: '1 / 1',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    borderStyle: 'dashed',
                                    borderWidth: 2,
                                    borderRadius: 2,
                                    color: 'text.secondary',
                                    borderColor: 'divider',
                                    '&:hover': {
                                        borderColor: 'primary.main',
                                        color: 'primary.main',
                                    },
                                }}
                            >
                                <AddPhotoAlternateOutlinedIcon sx={{ fontSize: 30, mb: 1 }} />
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    Dodaj kolejne
                                </Typography>
                            </Button>
                        )}
                    </Box>
                )}

                {uploadErrors.length > 0 && (
                    <Alert severity="warning" sx={{ mt: 1.5 }} onClose={() => setUploadErrors([])}>
                        <Stack spacing={0.25}>
                            {uploadErrors.map((err, i) => (
                                <Typography variant="body2" key={i}>{err}</Typography>
                            ))}
                        </Stack>
                    </Alert>
                )}
            </Box>

        </Stack>
    );
};

export default StepDetails;
