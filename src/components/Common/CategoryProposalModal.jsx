// CategoryProposalModal.jsx — zgłoszenie nowej kategorii przez mieszkańca.
// Nazwa i opis są na bieżąco porównywane z kategoriami istniejącymi w bazie
// (live fuzzy check) — użytkownik od razu widzi ostrzeżenie o możliwym duplikacie.
import { useEffect, useMemo, useState } from 'react';
import {
    Box, Button, Dialog, DialogContent, DialogTitle, IconButton, InputAdornment,
    Stack, TextField, Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { categorySuggestionService } from '../../services/categorySuggestionService';
import { findSimilarCategories } from '../../utils/categorySimilarity';
import { useToast } from './ToastProvider';
import { useAuth } from '../../context/AuthContext';

const MIN_NAME_LENGTH = 3;
const MIN_DESCRIPTION_LENGTH = 20;

const CategoryProposalModal = ({ open, onClose, categories = [], onSubmitted }) => {
    const { user } = useAuth();
    const showToast = useToast();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [touched, setTouched] = useState(false);

    useEffect(() => {
        if (open) {
            setName('');
            setDescription('');
            setSubmitting(false);
            setTouched(false);
        }
    }, [open]);

    // Live fuzzy check — porównanie z kategoriami z bazy + zatwierdzonymi propozycjami
    const similar = useMemo(
        () => (name.length >= MIN_NAME_LENGTH || description.length >= MIN_DESCRIPTION_LENGTH
            ? findSimilarCategories(name, description, categories)
            : []),
        [name, description, categories],
    );

    const nameError = touched && name.trim().length < MIN_NAME_LENGTH
        ? 'Nazwa musi mieć co najmniej 3 znaki' : '';
    const descriptionError = touched && description.trim().length < MIN_DESCRIPTION_LENGTH
        ? 'Opisz dokładnie zakres kategorii (min. 20 znaków)' : '';

    const handleSubmit = async () => {
        setTouched(true);
        if (name.trim().length < MIN_NAME_LENGTH || description.trim().length < MIN_DESCRIPTION_LENGTH) return;
        setSubmitting(true);
        try {
            await categorySuggestionService.submit({
                name,
                description,
                authorEmail: user?.email,
                authorName: [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email,
            });
            showToast({
                title: 'Dziękujemy za propozycję!',
                message: 'Kategoria trafiła do moderacji — administrator rozpatrzy ją wkrótce.',
                severity: 'success',
            });
            onSubmitted?.();
            onClose();
        } catch (err) {
            showToast({
                title: 'Nie udało się wysłać propozycji',
                message: 'Spróbuj ponownie za chwilę.',
                severity: 'error',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 'var(--radius-card)' } }}>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25, pb: 1 }}>
                <Box sx={{
                    width: 40, height: 40, borderRadius: '12px', flexShrink: 0,
                    bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <LightbulbOutlinedIcon />
                </Box>
                <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: '1.1rem' }}>Zaproponuj nową kategorię</Typography>
                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                        Twoja propozycja trafi do moderacji administratora
                    </Typography>
                </Box>
                <IconButton onClick={onClose} size="small" sx={{ ml: 'auto' }} aria-label="Zamknij">
                    <CloseIcon fontSize="small" />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 1 }}>
                <Stack spacing={2}>
                    <TextField
                        label="Nazwa kategorii"
                        placeholder="np. Rowerzy miejskie"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => setTouched(true)}
                        error={!!nameError}
                        helperText={nameError || 'Krótka, konkretna nazwa tematyczna'}
                        fullWidth
                        size="small"
                    />
                    <TextField
                        label="Opis i zakres kategorii"
                        placeholder="Co powinno wchodzić w tę kategorię? Jakie problemy obejmuje?"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        onBlur={() => setTouched(true)}
                        error={!!descriptionError}
                        helperText={descriptionError || 'Opisz, jakie zgłoszenia powinny trafiać do tej kategorii'}
                        fullWidth
                        multiline
                        minRows={4}
                        size="small"
                    />

                    {/* Ostrzeżenie o podobnych kategoriach w bazie */}
                    {similar.length > 0 && (
                        <Box sx={{
                            bgcolor: '#FEF9C3',
                            border: '1px solid #FDE047',
                            borderRadius: 'var(--radius-md)',
                            p: 1.75,
                        }}>
                            <Stack direction="row" spacing={1} alignItems="flex-start">
                                <WarningAmberRoundedIcon sx={{ fontSize: 20, color: '#B45309', mt: 0.25 }} />
                                <Box>
                                    <Typography sx={{ fontWeight: 700, fontSize: '0.875rem', color: '#B45309' }}>
                                        Podobna kategoria już istnieje w bazie
                                    </Typography>
                                    {similar.map((s) => (
                                        <Typography key={s.id} variant="body2" sx={{ color: '#92400E', mt: 0.5 }}>
                                             <strong>{s.label}</strong> — {s.reason}. Upewnij się, że Twoja propozycja nie duplikuje obecnych tematów.
                                        </Typography>
                                    ))}
                                </Box>
                            </Stack>
                        </Box>
                    )}

                    {name.trim().length >= MIN_NAME_LENGTH && similar.length === 0 && description.trim().length >= MIN_DESCRIPTION_LENGTH && (
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ color: '#059669' }}>
                            <CheckCircleRoundedIcon sx={{ fontSize: 18 }} />
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Nie znaleźliśmy podobnej kategorii — śmiało wysyłaj propozycję!
                            </Typography>
                        </Stack>
                    )}

                    <Button
                        variant="contained"
                        onClick={handleSubmit}
                        disabled={submitting || !name.trim() || !description.trim()}
                        sx={{
                            bgcolor: 'var(--accent-turquoise)',
                            fontWeight: 700,
                            py: 1.25,
                            '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                        }}
                    >
                        {submitting ? 'Wysyłam…' : 'Wyślij propozycję'}
                    </Button>
                </Stack>
            </DialogContent>
        </Dialog>
    );
};

export default CategoryProposalModal;
