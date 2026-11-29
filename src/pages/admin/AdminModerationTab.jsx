// AdminModerationTab.jsx — zakładka „Zgłoszone wiadomości” (WF-77…WF-79):
// kolejka naruszeń z pełnym kontekstem (treść, autor, zgłaszający, powód,
// licznik), decyzje moderatora (Przywróć / Usuń / Usuń + zablokuj) oraz
// Dziennik Moderacji (audit log).
import { useEffect, useState } from 'react';
import {
    Paper, Table, TableHead, TableBody, TableRow, TableCell, Button, Stack,
    Typography, Chip, IconButton, Box, Tooltip, CircularProgress, Dialog,
    DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Alert, Link,
} from '@mui/material';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import toast from 'react-hot-toast';
import { communityService } from '../../services/communityService';
import { categorySuggestionService } from '../../services/categorySuggestionService';
import { setProposalStatus } from '../../services/adminCacheStore';
import { useLanguage } from '../../i18n/LanguageContext';

const AdminModerationTab = ({ proposals = [] } = {}) => {
    const { t, tStatus } = useLanguage();
    const [queue, setQueue] = useState([]);
    const [log, setLog] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [banDialog, setBanDialog] = useState(null); // {reportId, authorId, authorName}
    const [banDuration, setBanDuration] = useState('7d');
    const [banReason, setBanReason] = useState('');
    const [proposalBusy, setProposalBusy] = useState(null);

    const load = async () => {
        setLoading(true);
        const [q, l] = await Promise.all([
            communityService.getModerationQueue().catch(() => []),
            communityService.getModerationLog().catch(() => []),
        ]);
        setQueue(Array.isArray(q) ? q : []);
        setLog(Array.isArray(l) ? l : []);
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const resolve = async (reportId, action, note) => {
        setBusyId(reportId);
        try {
            await communityService.resolveReport(reportId, action, note);
            toast.success(action === 'RESTORE'
                ? 'Zgłoszenie odrzucone — treść przywrócona.'
                : 'Treść usunięta, zgłoszenie rozpatrzone.');
            await load();
        } catch (err) {
            toast.error(err.response?.data?.message ?? 'Nie udało się rozpatrzyć zgłoszenia');
        } finally {
            setBusyId(null);
        }
    };

    const removeAndBan = async () => {
        if (!banDialog) return;
        try {
            const report = queue.find((r) => r.id === banDialog.reportId);
            if (report?.messageId) {
                // usunięcie treści przez decyzję moderacyjną (zapis w dzienniku)
                await communityService.resolveReport(report.id, 'DELETE', banReason.trim() || 'Spam — usunięto i zablokowano autora');
            }
            const until = banDuration === 'permanent'
                ? null
                : new Date(Date.now() + (banDuration === '24h' ? 24 : 24 * 7) * 3600 * 1000).toISOString();
            await communityService.banUser(banDialog.authorId, until, banReason.trim() || 'Nadużycia w dyskusjach (WF-78)');
            toast.success(`Treść usunięta, konto ${banDialog.authorName} zablokowane.`);
            setBanDialog(null);
            setBanReason('');
            await load();
        } catch (err) {
            toast.error(err.response?.data?.message ?? 'Nie udało się wykonać akcji');
        }
    };

    if (loading) {
        return <Paper sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={26} /></Paper>;
    }

    return (
        <Stack spacing={2}>
            {/* ===== Kolejka zgłoszeń ===== */}
            <Paper sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Typography variant="subtitle1" fontWeight={800}>
                        Zgłoszone wiadomości ({queue.length})
                    </Typography>
                    <Chip
                        size="small"
                        label={`${queue.filter((r) => (r.reportCount ?? 0) >= 3).length} × auto-ukryte (≥3 zgłoszeń)`}
                        color="warning"
                        sx={{ fontWeight: 800 }}
                    />
                </Stack>
                {queue.length === 0 ? (
                    <Alert severity="success">Brak zgłoszeń naruszeń — dyskusje są czyste</Alert>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Treść wiadomości</TableCell>
                                    <TableCell>Autor wiadomości</TableCell>
                                    <TableCell>Zgłaszający</TableCell>
                                    <TableCell>Powód i komentarz</TableCell>
                                    <TableCell>Zgłoszenie</TableCell>
                                    <TableCell align="right">Liczba zgłoszeń</TableCell>
                                    <TableCell align="right">Akcje</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {queue.map((r) => (
                                    <TableRow key={r.id} hover sx={{ bgcolor: (r.reportCount ?? 0) >= 3 ? 'rgba(239, 68, 68, 0.05)' : 'transparent' }}>
                                        <TableCell sx={{ maxWidth: 280 }}>
                                            <Typography variant="body2" sx={{ fontStyle: r.messageHidden ? 'italic' : 'normal', color: r.messageHidden ? 'text.disabled' : 'text.primary' }}>
                                                {r.messageDeleted
                                                    ? '(wiadomość usunięta)'
                                                    : r.messageHidden
                                                        ? '(wiadomość ukryta — oczekuje na decyzję)'
                                                        : `„${(r.messageContent ?? '—').slice(0, 140)}”`}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.messageAuthorName ?? '—'}</Typography>
                                            <Typography variant="caption" color="text.secondary">ID: {r.messageAuthorId ?? '—'}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="caption">użytkownik #{r.reporterId ?? '—'}</Typography>
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 220 }}>
                                            <Typography variant="body2">{r.reason ?? '—'}</Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {new Date(r.createdAt).toLocaleString('pl-PL')}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {r.complaintId ? (
                                                <Link href={`/zgloszenie/${r.complaintId}`} target="_blank" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700 }}>
                                                    #{r.complaintId} <OpenInNewOutlinedIcon sx={{ fontSize: 13 }} />
                                                </Link>
                                            ) : '—'}
                                        </TableCell>
                                        <TableCell align="right">
                                            <Chip
                                                size="small"
                                                label={`${r.reportCount ?? 1}×`}
                                                color={(r.reportCount ?? 0) >= 3 ? 'error' : 'default'}
                                                sx={{ fontWeight: 800 }}
                                            />
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Tooltip title="Przywróć (odrzuć zgłoszenie)">
                                                <IconButton size="small" color="success" disabled={busyId === r.id}
                                                    onClick={() => resolve(r.id, 'RESTORE', 'Zgłoszenie odrzucone przez moderatora')}>
                                                    <RestoreOutlinedIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Usuń wiadomość">
                                                <IconButton size="small" color="warning" disabled={busyId === r.id}
                                                    onClick={() => resolve(r.id, 'DELETE', 'Usunięto po rozpatrzeniu zgłoszenia')}>
                                                    <DeleteOutlineOutlinedIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Usuń i zablokuj użytkownika">
                                                <IconButton size="small" color="error" disabled={busyId === r.id || !r.messageAuthorId}
                                                    onClick={() => { setBanDialog({ reportId: r.id, authorId: r.messageAuthorId, authorName: r.messageAuthorName }); setBanDuration('7d'); setBanReason(''); }}>
                                                    <BlockOutlinedIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Box>
                )}
            </Paper>

            {/* ===== Propozycje nowych kategorii (WF-102) ===== */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                    Propozycje nowych kategorii ({proposals.filter((x) => x.status === 'pending' || x.status === 'PENDING_APPROVAL').length} oczekujących)
                </Typography>
                {proposals.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">Brak propozycji od mieszkańców.</Typography>
                ) : (
                    <Stack spacing={1}>
                        {proposals.map((prop) => (
                            <Stack key={prop.id} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}
                                sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <Typography variant="body2" fontWeight={800}>{prop.name ?? prop.label}</Typography>
                                        <Chip
                                            size="small" label={prop.status}
                                            sx={{
                                                fontWeight: 800, fontSize: '0.6rem', height: 18,
                                                bgcolor: prop.status === 'pending' ? 'rgba(217, 119, 6, 0.12)' : prop.status === 'approved' ? 'rgba(5, 150, 105, 0.12)' : 'rgba(148, 163, 184, 0.15)',
                                                color: prop.status === 'pending' ? '#B45309' : prop.status === 'approved' ? '#047857' : 'var(--text-secondary)',
                                            }}
                                        />
                                    </Stack>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                        {prop.description || '—'} · od {prop.proposedByName ?? prop.proposedByEmail ?? 'mieszkaniec'}
                                    </Typography>
                                </Box>
                                {(prop.status === 'pending' || prop.status === 'PENDING_APPROVAL') && (
                                    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                                        <Button
                                            size="small" variant="contained" color="success"
                                            disabled={proposalBusy === prop.id}
                                            onClick={async () => {
                                                setProposalBusy(prop.id);
                                                try {
                                                    await categorySuggestionService.approve(prop.id);
                                                    setProposalStatus(prop.id, 'approved');
                                                    toast.success(`Kategoria „${prop.name ?? prop.label}” zatwierdzona`);
                                                } catch {
                                                    toast.error('Nie udało się zatwierdzić kategorii');
                                                } finally {
                                                    setProposalBusy(null);
                                                }
                                            }}
                                            sx={{ fontWeight: 800, textTransform: 'none' }}
                                        >
                                            Zatwierdź kategorię
                                        </Button>
                                        <Button
                                            size="small" variant="outlined" color="error"
                                            disabled={proposalBusy === prop.id}
                                            onClick={async () => {
                                                setProposalBusy(prop.id);
                                                try {
                                                    await categorySuggestionService.reject(prop.id, 'Odrzucona przez administratora');
                                                    setProposalStatus(prop.id, 'rejected');
                                                    toast.success('Propozycję odrzucono');
                                                } finally {
                                                    setProposalBusy(null);
                                                }
                                            }}
                                            sx={{ fontWeight: 700, textTransform: 'none' }}
                                        >
                                            Odrzuć
                                        </Button>
                                    </Stack>
                                )}
                            </Stack>
                        ))}
                    </Stack>
                )}
            </Paper>

            {/* ===== Dziennik moderacji (audit log) ===== */}
            <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                    Dziennik moderacji (audit log)
                </Typography>
                {log.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">Brak wpisów.</Typography>
                ) : (
                    <Stack spacing={0.75}>
                        {log.map((a) => (
                            <Stack key={a.id} direction="row" spacing={1.25} alignItems="center" sx={{ p: 1, bgcolor: 'var(--bg-secondary)', borderRadius: '10px', flexWrap: 'wrap', useFlexGap: true }}>
                                <Chip
                                    size="small"
                                    label={a.action}
                                    color={String(a.action).includes('BAN') ? 'error' : String(a.action).includes('DELETE') ? 'warning' : 'default'}
                                    sx={{ fontWeight: 800, fontSize: '0.62rem' }}
                                />
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                    moderator #{a.moderatorId}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ flex: 1, minWidth: 160 }}>
                                    {String(a.action).includes('BAN') ? 'konto' : 'treść'} #{a.targetId ?? '—'} · {a.reason ?? '—'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {new Date(a.performedAt).toLocaleString('pl-PL')}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>
                )}
            </Paper>

            {/* ===== Modalka usuń + zablokuj ===== */}
            <Dialog open={Boolean(banDialog)} onClose={() => setBanDialog(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>Usuń i zablokuj użytkownika</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        Treść zostanie usunięta, a konto <strong>{banDialog?.authorName}</strong> straci
                        możliwość pisania i głosowania (WF-78).
                    </Typography>
                    <TextField
                        select fullWidth size="small" label="Czas blokady"
                        value={banDuration}
                        onChange={(e) => setBanDuration(e.target.value)}
                    >
                        <MenuItem value="24h">Na 24 godziny</MenuItem>
                        <MenuItem value="7d">Na 7 dni</MenuItem>
                        <MenuItem value="permanent">Bezterminowo</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth size="small" multiline minRows={2} sx={{ mt: 1.5 }}
                        label="Powód (zapis w dzienniku moderacji)"
                        value={banReason}
                        onChange={(e) => setBanReason(e.target.value.slice(0, 300))}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBanDialog(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
                    <Button variant="contained" color="error" onClick={removeAndBan}>
                        Usuń i zablokuj
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
};

export default AdminModerationTab;
