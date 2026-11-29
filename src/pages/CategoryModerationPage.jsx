// CategoryModerationPage.jsx — moderacja propozycji kategorii (/moderacja-kategorii).
// Administrator widzi propozycje mieszkańców (PENDING_APPROVAL), może poprawić
// nazwę/opis przed publikacją i zatwierdzić lub odrzucić zgłoszenie.
import { useEffect, useMemo, useState } from 'react';
import {
    Box, Chip, Container, Typography, Stack, Button, Card, CardContent,
    Tabs, Tab, TextField, Skeleton, Dialog, DialogTitle, DialogContent,
    DialogActions, Avatar,
} from '@mui/material';
import PendingOutlinedIcon from '@mui/icons-material/PendingOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { categorySuggestionService, SUGGESTION_STATUS } from '../services/categorySuggestionService';
import { complaintService } from '../services/complaintService';
import { findSimilarCategories } from '../utils/categorySimilarity';
import { useToast } from '../components/Common/ToastProvider';

const formatDate = (value) => (value ? new Date(value).toLocaleString('pl-PL') : '—');

const SuggestionCard = ({ suggestion, dbCategories, onReject }) => {
    const showToast = useToast();
    const [editing, setEditing] = useState({ name: suggestion.name, description: suggestion.description });
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [expanded, setExpanded] = useState(false);

    // Automatyczna podpowiedź systemu: czy w bazie istnieje podobna kategoria?
    const similar = useMemo(
        () => findSimilarCategories(suggestion.name, suggestion.description, dbCategories),
        [suggestion, dbCategories],
    );

    const saveEdits = async () => {
        setSaving(true);
        try {
            await categorySuggestionService.approve(suggestion.id, {
                name: editing.name.trim() || suggestion.name,
                description: editing.description.trim() || suggestion.description,
            });
            showToast({ title: 'Kategoria zatwierdzona', message: `„${editing.name.trim()}” jest już widoczna dla mieszkańców.` });
        } catch {
            showToast({ title: 'Nie udało się zatwierdzić', message: 'Spróbuj ponownie.', severity: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const isPending = suggestion.status === SUGGESTION_STATUS.PENDING_APPROVAL;

    return (
        <Card sx={{ borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
            <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Avatar sx={{ bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)', fontWeight: 800 }}>
                        {(editing.name || '?')[0].toUpperCase()}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5, mb: 0.5 }}>
                            <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                                {suggestion.name}
                            </Typography>
                            <Chip
                                size="small"
                                label={isPending ? 'Oczekuje na decyzję' : suggestion.status === SUGGESTION_STATUS.APPROVED ? 'Zatwierdzona' : 'Odrzucona'}
                                color={isPending ? 'warning' : suggestion.status === SUGGESTION_STATUS.APPROVED ? 'success' : 'default'}
                                sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
                            />
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25, color: 'var(--text-secondary)', flexWrap: 'wrap', gap: 0.5 }}>
                            <Typography variant="caption">
                                Autor: {suggestion.authorName}{suggestion.authorEmail ? ` (${suggestion.authorEmail})` : ''}
                            </Typography>
                            <Typography variant="caption">• {formatDate(suggestion.createdAt)}</Typography>
                        </Stack>

                        {/* Edytowalny opis — admin może poprawić przed publikacją */}
                        {isPending && dirty ? (
                            <Stack spacing={1.25}>
                                <TextField
                                    size="small"
                                    label="Nazwa kategorii"
                                    value={editing.name}
                                    onChange={(e) => setEditing((s) => ({ ...s, name: e.target.value }))}
                                    fullWidth
                                />
                                <TextField
                                    size="small"
                                    multiline
                                    minRows={3}
                                    label="Opis i zakres kategorii"
                                    value={editing.description}
                                    onChange={(e) => setEditing((s) => ({ ...s, description: e.target.value }))}
                                    fullWidth
                                />
                            </Stack>
                        ) : (
                            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                                {suggestion.description}
                            </Typography>
                        )}

                        {/* Podpowiedź systemu o podobnych kategoriach */}
                        {similar.length > 0 && (
                            <Box sx={{
                                mt: 1.5, bgcolor: '#FEF9C3', border: '1px solid #FDE047',
                                borderRadius: 'var(--radius-md)', p: 1.25,
                            }}>
                                <Stack direction="row" spacing={0.75} alignItems="flex-start">
                                    <WarningAmberRoundedIcon sx={{ fontSize: 17, color: '#B45309' }} />
                                    <Typography variant="caption" sx={{ color: '#92400E' }}>
                                        <strong>Powiązane w bazie:</strong>{' '}
                                        {similar.map((s) => `${s.label} (${s.reason})`).join(' · ')}
                                    </Typography>
                                </Stack>
                            </Box>
                        )}

                        {suggestion.status === SUGGESTION_STATUS.REJECTED && suggestion.rejectReason && (
                            <Typography variant="caption" sx={{ color: 'error.main', display: 'block', mt: 1 }}>
                                Powód odrzucenia: {suggestion.rejectReason}
                            </Typography>
                        )}

                        {/* Akcje administratora */}
                        {isPending && (
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
                                {dirty ? (
                                    <>
                                        <Button
                                            variant="contained"
                                            startIcon={<SaveOutlinedIcon />}
                                            disabled={saving || !editing.name.trim()}
                                            onClick={saveEdits}
                                            sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                                        >
                                            Zapisz i zatwierdź
                                        </Button>
                                        <Button size="small" onClick={() => setDirty(false)} sx={{ textTransform: 'none' }}>
                                            Anuluj edycję
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            variant="contained"
                                            onClick={() => categorySuggestionService.approve(suggestion.id)
                                                .then(() => showToast({ title: 'Kategoria zatwierdzona', message: `„${suggestion.name}” jest już widoczna dla mieszkańców.` }))
                                                .catch(() => showToast({ title: 'Nie udało się zatwierdzić', message: 'Spróbuj ponownie.', severity: 'error' }))}
                                            sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, whiteSpace: 'nowrap', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                                        >
                                            ✓ Zatwierdź kategorię
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            color="error"
                                            onClick={() => { onReject(suggestion); }}
                                            sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
                                        >
                                            ✕ Odrzuć
                                        </Button>
                                        <Button
                                            size="small"
                                            onClick={() => setDirty(true)}
                                            startIcon={<ExpandMoreIcon sx={{ transform: 'rotate(-90deg)', fontSize: 18 }} />}
                                            sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
                                        >
                                            Edytuj przed publikacją
                                        </Button>
                                    </>
                                )}
                            </Stack>
                        )}
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
};

const CategoryModerationPage = () => {
    const showToast = useToast();
    const [suggestions, setSuggestions] = useState([]);
    const [dbCategories, setDbCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState(0);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [rejectReason, setRejectReason] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const [items, cats] = await Promise.all([
                categorySuggestionService.getAll(),
                complaintService.getCategories().catch(() => []),
            ]);
            setSuggestions(items);
            setDbCategories(Array.isArray(cats) ? cats : []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        return categorySuggestionService.subscribe(load);
    }, []);

    const pending = suggestions.filter((s) => s.status === SUGGESTION_STATUS.PENDING_APPROVAL);
    const approved = suggestions.filter((s) => s.status === SUGGESTION_STATUS.APPROVED);
    const rejected = suggestions.filter((s) => s.status === SUGGESTION_STATUS.REJECTED);

    const visible = [pending, approved, rejected][tab] ?? [];

    const confirmReject = async () => {
        if (!rejectTarget) return;
        try {
            await categorySuggestionService.reject(rejectTarget.id, rejectReason.trim());
            showToast({ title: 'Propozycja odrzucona', message: 'Autor zobaczy status w swoim panelu.', severity: 'info' });
        } catch {
            showToast({ title: 'Nie udało się odrzucić', message: 'Spróbuj ponownie.', severity: 'error' });
        }
        setRejectTarget(null);
        setRejectReason('');
    };

    return (
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            <Typography variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                Moderacja kategorii
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, mb: 3 }}>
                Propozycje nowych kategorii od mieszkańców. Zatwierdzone kategorie pojawiają się na stronie głównej i w formularzach zgłoszeń.
            </Typography>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}>
                <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ '& .MuiTab-root': { whiteSpace: 'nowrap', textTransform: 'none', fontWeight: 700 } }}>
                    <Tab icon={<PendingOutlinedIcon fontSize="small" />} iconPosition="start" label={`Oczekujące (${pending.length})`} />
                    <Tab icon={<CheckCircleOutlinedIcon fontSize="small" />} iconPosition="start" label={`Zatwierdzone (${approved.length})`} />
                    <Tab icon={<CancelOutlinedIcon fontSize="small" />} iconPosition="start" label={`Odrzucone (${rejected.length})`} />
                </Tabs>
            </Box>

            {loading ? (
                <Stack spacing={2}>
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} sx={{ borderRadius: 'var(--radius-card)' }}>
                            <CardContent>
                                <Skeleton width="40%" height={26} />
                                <Skeleton width="90%" height={18} />
                                <Skeleton width="70%" height={18} />
                            </CardContent>
                        </Card>
                    ))}
                </Stack>
            ) : visible.length === 0 ? (
                <Box sx={{
                    textAlign: 'center', py: 10,
                    bgcolor: 'var(--surface-white)', borderRadius: 'var(--radius-card)',
                    border: '1px dashed rgba(15, 23, 42, 0.12)',
                }}>
                    <Typography sx={{ fontSize: '2.4rem', mb: 1 }}></Typography>
                    <Typography fontWeight={700}>
                        {tab === 0 ? 'Brak propozycji oczekujących na decyzję' : tab === 1 ? 'Brak zatwierdzonych kategorii' : 'Brak odrzuconych propozycji'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                        {tab === 0 ? 'Gdy mieszkaniec zaproponuje nową kategorię, pojawi się tutaj.' : 'Wszystko jest w porządku.'}
                    </Typography>
                </Box>
            ) : (
                <Stack spacing={2}>
                    {visible.map((s) => (
                        <SuggestionCard
                            key={s.id}
                            suggestion={s}
                            dbCategories={dbCategories}
                            onReject={setRejectTarget}
                        />
                    ))}
                </Stack>
            )}

            {/* Dialog odrzucenia z powodem */}
            <Dialog open={!!rejectTarget} onClose={() => setRejectTarget(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>Odrzucić propozycję?</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 1.5 }}>
                        {rejectTarget?.name} — podaj krótki powód decyzji (opcjonalny).
                    </Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        size="small"
                        multiline
                        minRows={2}
                        label="Powód odrzucenia"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 2.5, pb: 2 }}>
                    <Button onClick={() => setRejectTarget(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
                    <Button variant="contained" color="error" onClick={confirmReject} sx={{ fontWeight: 700 }}>
                        Odrzuć propozycję
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default CategoryModerationPage;
