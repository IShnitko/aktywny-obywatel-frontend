// AdminControlPanel.jsx — Panel Zarządzania Urzędu na stronie zgłoszenia
// (/zgloszenie/:id), widoczny wyłącznie dla ADMIN/MODERATOR:
//  1. Zmiana statusu zgłoszenia (Nowe → Przekazane → W realizacji → Rozwiązane
//     → Zarchiwizowane) z komentarzem zapisywanym w historii (WF-28).
//  2. Wybór odpowiedzialnej instytucji (wydziału) i ręczne przekierowanie (WF-21).
import { useState } from 'react';
import {
    Box, Stack, Typography, Paper, TextField, MenuItem, Button, Chip, Alert, Collapse,
} from '@mui/material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';

const STATUS_OPTIONS = [
    { value: 'NEW', label: 'Zgłoszone', color: '#1565C0' },
    { value: 'ROUTED', label: 'Przekazane do instytucji', color: '#F57F17' },
    { value: 'IN_PROGRESS', label: 'W realizacji', color: '#00897B' },
    { value: 'RESOLVED', label: 'Rozwiązane', color: '#2E7D32' },
    { value: 'ARCHIVED', label: 'Zarchiwizowane', color: '#757575' },
];

// Instytucje miejskie (spójne z katalogiem routing_rules / departments)
const DEPARTMENTS = [
    'Zarząd Dróg i Utrzymania Miasta we Wrocławiu',
    'Zarząd Zieleni Miejskiej we Wrocławiu',
    'Ekosystem Sp. z o.o.',
    'Miejskie Przedsiębiorstwo Wodociągów i Kanalizacji we Wrocławiu',
    'Miejskie Przedsiębiorstwo Komunikacyjne we Wrocławiu',
    'Straż Miejska Wrocławia',
    'Wojewódzki Inspektorat Ochrony Środowiska we Wrocławiu',
    'Państwowe Gospodarstwo Wodne Wody Polskie',
    'Wrocławskie Centrum Sprawiedliwości Naprawczej',
];

const AdminControlPanel = ({ complaint, onChanged }) => {
    const { tStatus } = useLanguage();
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState(complaint?.status ?? 'NEW');
    const [comment, setComment] = useState('');
    const [department, setDepartment] = useState(complaint?.assignedDepartment ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    if (!complaint) return null;

    const applyStatus = async (newStatus) => {
        setBusy(true);
        setError(null);
        try {
            await adminService.updateReportStatus(complaint.id, newStatus, comment.trim() || null);
            toast.success(`Status zmieniony na: ${tStatus(newStatus)}`);
            setComment('');
            onChanged?.();
        } catch (err) {
            setError(err.response?.data?.message ?? 'Nie udało się zmienić statusu');
        } finally {
            setBusy(false);
        }
    };

    const reroute = async () => {
        if (!department) return;
        setBusy(true);
        setError(null);
        try {
            await adminService.updateReport(complaint.id, { department });
            toast.success(`Zgłoszenie przekazano do: ${department}`);
            onChanged?.();
        } catch (err) {
            setError(err.response?.data?.message ?? 'Nie udało się przekierować zgłoszenia');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Paper sx={{
            p: 2,
            border: '1px solid rgba(124, 58, 237, 0.35)',
            bgcolor: 'rgba(124, 58, 237, 0.04)',
            borderRadius: 'var(--radius-card)',
        }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Stack direction="row" spacing={1.25} alignItems="center">
                    <Box sx={{
                        width: 38, height: 38, borderRadius: '11px', flexShrink: 0,
                        bgcolor: 'rgba(124, 58, 237, 0.12)', color: '#6D28D9',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <AdminPanelSettingsOutlinedIcon />
                    </Box>
                    <Box>
                        <Typography variant="subtitle1" fontWeight={800}>
                            Panel Zarządzania Urzędu / Administratora
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            Zmiana statusu, komentarz do historii i ręczne przekierowanie do instytucji
                        </Typography>
                    </Box>
                </Stack>
                <Button
                    size="small"
                    endIcon={open ? <ExpandLessOutlinedIcon /> : <ExpandMoreOutlinedIcon />}
                    onClick={() => setOpen((v) => !v)}
                    sx={{ textTransform: 'none', fontWeight: 800 }}
                >
                    {open ? 'Zwiń' : 'Zarządzaj'}
                </Button>
            </Stack>

            <Collapse in={open}>
                <Stack spacing={2} sx={{ mt: 2 }}>
                    {error && <Alert severity="warning">{error}</Alert>}

                    {/* Zmiana statusu */}
                    <Box>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>
                            STATUS ZGŁOSZENIA
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 0.75 }} useFlexGap flexWrap="wrap">
                            {STATUS_OPTIONS.map((opt) => (
                                <Chip
                                    key={opt.value}
                                    label={opt.label}
                                    clickable
                                    disabled={busy}
                                    onClick={() => setStatus(opt.value)}
                                    sx={{
                                        fontWeight: status === opt.value ? 800 : 600,
                                        bgcolor: status === opt.value ? opt.color : 'transparent',
                                        color: status === opt.value ? '#fff' : 'var(--text-secondary)',
                                        border: '1px solid',
                                        borderColor: status === opt.value ? opt.color : 'rgba(15, 23, 42, 0.15)',
                                    }}
                                />
                            ))}
                        </Stack>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 1.25 }} alignItems={{ sm: 'center' }}>
                            <TextField
                                size="small"
                                fullWidth
                                label="Komentarz do historii statusów (opcjonalny)"
                                placeholder="np. Ekipa ZDiUM skierowana na miejsce, zlecenie nr …"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                            <Button
                                variant="contained"
                                disabled={busy || status === complaint.status}
                                onClick={() => applyStatus(status)}
                                startIcon={<SwapHorizOutlinedIcon />}
                                sx={{ bgcolor: '#7C3AED', fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap', '&:hover': { bgcolor: '#6D28D9' } }}
                            >
                                Zapisz status
                            </Button>
                        </Stack>
                    </Box>

                    {/* Przekierowanie do instytucji */}
                    <Box>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>
                            ODPOWIEDZIALNA INSTYTUCJA (ROUTING)
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 0.75 }} alignItems={{ sm: 'center' }}>
                            <TextField
                                select
                                size="small"
                                fullWidth
                                label="Instytucja / wydział"
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                            >
                                <MenuItem value="">— wybierz —</MenuItem>
                                {DEPARTMENTS.map((d) => (
                                    <MenuItem key={d} value={d}>{d}</MenuItem>
                                ))}
                            </TextField>
                            <Button
                                variant="outlined"
                                disabled={busy || !department || department === complaint.assignedDepartment}
                                onClick={reroute}
                                sx={{ fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap', minWidth: 200 }}
                            >
                                Przekaż zgłoszenie ponownie
                            </Button>
                        </Stack>
                    </Box>
                </Stack>
            </Collapse>
        </Paper>
    );
};

export default AdminControlPanel;
