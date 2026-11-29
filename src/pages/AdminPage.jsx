// AdminPage.jsx — Panel Administracyjny w układzie Dashboard z bocznym menu.
// Zakładki: Inicjatywy mieszkańców (GŁÓWNA) / Zgłoszenia i Routing /
// Strefa Urzędnika / Moderacja społeczności / Analityka i SLA / Użytkownicy /
// Routing i Wydziały. Dane z adminCacheStore — przełączanie zakładek 0 ms,
// akcje z optimistic updates, przycisk „Odśwież dane” (RefreshCw).
import { useState, useEffect } from 'react';
import {
    Container, Box, Paper, Stack, Typography, Button, Chip, TextField,
    Table, TableHead, TableBody, TableRow, TableCell, IconButton, Select, MenuItem,
    FormControl, InputLabel, Dialog, DialogTitle, DialogContent, DialogActions,
    InputAdornment, TablePagination, List, ListItem,
    ListItemButton, ListItemIcon, ListItemText, Badge, Alert, Divider, Skeleton,
    Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import RefreshIcon from '@mui/icons-material/Refresh';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import BusinessCenterOutlinedIcon from '@mui/icons-material/BusinessCenterOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import { STATUS_COLORS, STATUS_LABELS } from '../config/mapConfig';
import toast from 'react-hot-toast';
import { adminService } from '../services/adminService';
import { useAdminData } from '../hooks/useAdminData';
import { useSearchParams } from 'react-router-dom';

import AdminInitiativesTab from './admin/AdminInitiativesTab';
import AdminOfficerTab from './admin/AdminOfficerTab';
import AdminModerationTab from './admin/AdminModerationTab';
import AdminAnalyticsTab from './admin/AdminAnalyticsTab';
import AdminAuditTab from './admin/AdminAuditTab';

const STATUS_OPTIONS = [
    { value: 'NEW', label: 'Zgłoszone' },
    { value: 'ROUTED', label: 'Przekazane' },
    { value: 'IN_PROGRESS', label: 'W realizacji' },
    { value: 'RESOLVED', label: 'Rozwiązane' },
    { value: 'ARCHIVED', label: 'Zarchiwizowane' },
];

const SECTIONS = [
    { key: 'initiatives', label: 'Inicjatywy mieszkańców', icon: <LightbulbOutlinedIcon /> },
    { key: 'reports', label: 'Zgłoszenia i Routing', icon: <ReportProblemOutlinedIcon /> },
    { key: 'officer', label: 'Strefa Urzędnika (Instytucje)', icon: <BusinessCenterOutlinedIcon /> },
    { key: 'moderation', label: 'Moderacja społeczności', icon: <FlagOutlinedIcon /> },
    { key: 'analytics', label: 'Analityka i SLA', icon: <QueryStatsOutlinedIcon /> },
    { key: 'users', label: 'Użytkownicy', icon: <PeopleOutlineOutlinedIcon /> },
    { key: 'audit', label: 'Dziennik audytu', icon: <HistoryOutlinedIcon /> },
];

const AdminPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [section, setSectionState] = useState(searchParams.get('tab') || 'initiatives');
    const { data, refreshing, error, refresh } = useAdminData();

    const setSection = (key) => {
        setSectionState(key);
        setSearchParams(key === 'initiatives' ? {} : { tab: key });
    };

    // Licznik oczekujących działań: kolejka naruszeń + propozycje kategorii
    const pendingCount = (data?.queue?.length ?? 0) + (data?.proposals?.filter((p) => p.status === 'pending' || p.status === 'PENDING_APPROVAL').length ?? 0);

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
                <Box>
                    <Typography component="h1" variant="h5" fontWeight={800} gutterBottom>
                        Panel Administracyjny
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Inicjatywy, zgłoszenia, strefa urzędnika, moderacja i analityka urzędu.
                    </Typography>
                </Box>
                <Button
                    variant="outlined"
                    startIcon={<RefreshIcon sx={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />}
                    onClick={refresh}
                    disabled={refreshing}
                    sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
                >
                    {refreshing ? 'Odświeżam…' : 'Odśwież dane'}
                </Button>
            </Stack>

            {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexDirection: { xs: 'column', md: 'row' } }}>
                {/* Boczne menu */}
                <Paper sx={{
                    width: { xs: '100%', md: 250 }, flexShrink: 0,
                    borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)',
                    position: { md: 'sticky' }, top: { md: 84 },
                    overflow: 'auto',
                }}>
                    <List disablePadding sx={{ p: 1 }}>
                        {SECTIONS.map((sec) => {
                            const active = section === sec.key;
                            const badge = sec.key === 'moderation' ? pendingCount : null;
                            return (
                                <ListItem key={sec.key} disablePadding sx={{ mb: 0.5 }}>
                                    <ListItemButton
                                        selected={active}
                                        onClick={() => setSection(sec.key)}
                                        sx={{
                                            borderRadius: '12px', py: 1.1,
                                            '&.Mui-selected': {
                                                bgcolor: 'rgba(20, 184, 166, 0.12)',
                                                '&:hover': { bgcolor: 'rgba(20, 184, 166, 0.16)' },
                                            },
                                        }}
                                    >
                                        <ListItemIcon sx={{ minWidth: 36, color: active ? 'var(--accent-turquoise-hover)' : 'var(--text-navy)' }}>
                                            <Badge
                                                color="error"
                                                badgeContent={badge || null}
                                                sx={{ '& .MuiBadge-badge': { right: -6, fontWeight: 800, fontSize: '0.6rem', minWidth: 16, height: 16 } }}
                                            >
                                                {sec.icon}
                                            </Badge>
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={sec.label}
                                            primaryTypographyProps={{ fontWeight: active ? 800 : 600, fontSize: '0.85rem' }}
                                        />
                                    </ListItemButton>
                                </ListItem>
                            );
                        })}
                    </List>
                    <Divider sx={{ borderColor: 'rgba(15, 23, 42, 0.08)' }} />
                    <Box sx={{ px: 2, py: 1.5 }}>
                        <Typography variant="caption" color="text.secondary">
                            Cache pamięci: staleTime 5 min · przełączanie zakładek bez zapytań
                        </Typography>
                    </Box>
                </Paper>

                {/* Treść zakładki */}
                <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
                    {section === 'initiatives' && (
                        refreshing && data.reports.length === 0
                            ? <Stack spacing={2}>{[1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={110} />)}</Stack>
                            : <AdminInitiativesTab reports={data.reports} />
                    )}
                    {section === 'reports' && <ReportsTab />}
                    {section === 'officer' && <AdminOfficerTab reports={data.reports} />}
                    {section === 'moderation' && <AdminModerationTab proposals={data.proposals} />}
                    {section === 'analytics' && <AdminAnalyticsTab />}
                    {section === 'users' && <UsersTab />}
                    {section === 'audit' && <AdminAuditTab />}
                </Box>
            </Box>
        </Container>
    );
};

// --- Tab: Zgłoszenia i Routing (WF-20 status, WF-21 re-routing, WF-23 CSV) ---
const ReportsTab = () => {
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [urgentFilter, setUrgentFilter] = useState('');
    const [sortOrder, setSortOrder] = useState('desc');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(20);
    const [totalElements, setTotalElements] = useState(0);
    const [editDialog, setEditDialog] = useState(null);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchReports = async () => {
            setLoading(true);
            setError(null);
            try {
                const filters = {};
                if (statusFilter) filters.status = statusFilter;
                if (query) filters.search = query;
                if (sortOrder) filters.sortOrder = sortOrder;
                const response = await adminService.getAllReports(filters, page, rowsPerPage);
                setReports(response.content);
                setTotalElements(response.totalElements);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, [query, statusFilter, sortOrder, page, rowsPerPage]);

    const handleChangePage = (event, newPage) => setPage(newPage);
    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const exportCSV = async () => {
        try {
            const filters = {};
            if (statusFilter) filters.status = statusFilter;
            if (query) filters.search = query;
            const response = await adminService.exportReportsCSV(filters);
            const blob = response instanceof Blob
                ? response
                : new Blob([response.csvContent || response], { type: 'text/csv;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zgloszenia_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success(`Wyeksportowano ${totalElements} zgłoszeń.`);
        } catch (err) {
            toast.error('Nie udało się wyeksportować zgłoszeń.');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Czy na pewno chcesz usunąć to zgłoszenie?')) return;
        try {
            await adminService.deleteReport(id);
            toast.success('Zgłoszenie zostało usunięte.');
            setReports(prev => prev.filter(r => r.id !== id));
        } catch {
            toast.error('Nie udało się usunąć zgłoszenia.');
        }
    };

    // Filtr pilności (po stronie klienta)
    const visibleReports = reports.filter((r) => {
        if (urgentFilter === 'yes' && !r.urgent) return false;
        if (urgentFilter === 'no' && r.urgent) return false;
        return true;
    });

    if (loading && reports.length === 0) {
        return (
            <Stack spacing={1.5}>
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} variant="rounded" height={54} />)}
            </Stack>
        );
    }

    if (error) {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography variant="body2" color="error.main" align="center" sx={{ py: 4 }}>{error}</Typography>
            </Paper>
        );
    }

    return (
        <Paper sx={{ p: 2 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }} useFlexGap flexWrap="wrap">
                <TextField
                    size="small"
                    placeholder="Szukaj…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                    }}
                    sx={{ flex: 1, minWidth: 180 }}
                />
                <FormControl size="small" sx={{ minWidth: 170 }}>
                    <InputLabel>Status</InputLabel>
                    <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
                        <MenuItem value="">Wszystkie</MenuItem>
                        {STATUS_OPTIONS.map((opt) => (
                            <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: 130 }}>
                    <InputLabel>Pilne</InputLabel>
                    <Select value={urgentFilter} label="Pilne" onChange={(e) => setUrgentFilter(e.target.value)}>
                        <MenuItem value="">Wszystkie</MenuItem>
                        <MenuItem value="yes">Tylko pilne</MenuItem>
                        <MenuItem value="no">Bez pilnych</MenuItem>
                    </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>Sortowanie</InputLabel>
                    <Select value={sortOrder} label="Sortowanie" onChange={(e) => { setSortOrder(e.target.value); setPage(0); }}>
                        <MenuItem value="desc">Od najnowszych</MenuItem>
                        <MenuItem value="asc">Od najstarszych</MenuItem>
                    </Select>
                </FormControl>
                <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportCSV}>
                    CSV
                </Button>
            </Stack>

            <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>ID</TableCell>
                            <TableCell>Tytuł</TableCell>
                            <TableCell>Autor</TableCell>
                            <TableCell>Instytucja</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Data</TableCell>
                            <TableCell align="right">Akcje</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {visibleReports.map((r) => (
                            <TableRow key={r.id} hover>
                                <TableCell>
                                    <Stack direction="row" spacing={0.75} alignItems="center">
                                        {r.urgent && <Chip size="small" label="PILNE" color="error" sx={{ fontWeight: 800, fontSize: '0.58rem', height: 18 }} />}
                                        <span>{r.id}</span>
                                    </Stack>
                                </TableCell>
                                <TableCell sx={{ maxWidth: 260 }}>{r.title}</TableCell>
                                <TableCell>{r.author ? `${r.author.firstName} (${r.author.email})` : 'Anonim'}</TableCell>
                                <TableCell sx={{ maxWidth: 180 }}>
                                    <Typography variant="caption" color="text.secondary">{r.assignedDepartment || '—'}</Typography>
                                </TableCell>
                                <TableCell>
                                    <Chip size="small" label={STATUS_LABELS[r.status] ?? r.status}
                                        sx={{ bgcolor: `${STATUS_COLORS[r.status] ?? '#757575'}1A`, color: STATUS_COLORS[r.status] ?? '#757575', fontWeight: 800 }} />
                                </TableCell>
                                <TableCell>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('pl-PL') : '—'}</TableCell>
                                <TableCell align="right">
                                    <IconButton size="small" aria-label={`Edytuj zgłoszenie #${r.id}`} onClick={() => setEditDialog(r)}><EditIcon fontSize="small" /></IconButton>
                                    <IconButton size="small" aria-label={`Usuń zgłoszenie #${r.id}`} onClick={() => handleDelete(r.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <TablePagination
                    component="div"
                    count={totalElements}
                    page={page}
                    onPageChange={handleChangePage}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    labelRowsPerPage="Wierszy na stronie:"
                    labelDisplayedRows={({ from, to, count }) => `${from}–${to} z ${count}`}
                />
            </Box>

            <Dialog open={Boolean(editDialog)} onClose={() => setEditDialog(null)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>
                    Zgłoszenie #{editDialog?.id} — status
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <FormControl size="small" fullWidth>
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={editDialog?.status ?? 'NEW'}
                                label="Status"
                                onChange={(e) => setEditDialog({ ...editDialog, status: e.target.value })}
                            >
                                {STATUS_OPTIONS.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <TextField
                            size="small" fullWidth multiline minRows={2}
                            label="Komentarz do historii (opcjonalny)"
                            value={editDialog?.comment ?? ''}
                            onChange={(e) => setEditDialog({ ...editDialog, comment: e.target.value })}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditDialog(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
                    <Button
                        variant="contained"
                        sx={{ fontWeight: 800, textTransform: 'none' }}
                        onClick={async () => {
                            try {
                                await adminService.updateReportStatus(editDialog.id, editDialog.status, editDialog.comment ?? null);
                                setReports(prev => prev.map(r => r.id === editDialog.id ? { ...r, status: editDialog.status } : r));
                                toast.success(`Status zgłoszenia #${editDialog.id} zaktualizowany.`);
                                setEditDialog(null);
                            } catch {
                                toast.error('Nie udało się zaktualizować statusu.');
                            }
                        }}
                    >
                        Zapisz
                    </Button>
                </DialogActions>
            </Dialog>
        </Paper>
    );
};

// --- Tab: Użytkownicy (WF-24) ---
const UsersTab = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchUsers = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await adminService.getUsers();
                setUsers(response);
            } catch (err) {
                setError(err.message);
                console.error('Error fetching users:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    const removeUser = async (id) => {
        if (!window.confirm(
            'Czy na pewno chcesz usunć to konto? Zgodnie z RODO (art. 17) dane osobowe zostaną '
            + 'zanonimizowane, przyszłe deklaracje udziału usunięte, a sesje odwołane. '
            + 'Treści publiczne pozostaną jako „Użytkownik usunięty”.'
        )) return;
        try {
            await adminService.deleteUser(id);
            toast.success('Konto usunięte, dane osobowe zanonimizowane (RODO).');
            setUsers(prev => prev.filter(u => u.id !== id));
        } catch (err) {
            toast.error('Nie udało się usunąć konta użytkownika.');
            console.error('Error deleting user:', err);
        }
    };

    const toggleBlocked = async (user) => {
        try {
            await adminService.setUserBlocked(user.id, !user.blocked);
            toast.success(!user.blocked ? 'Konto zablokowane (sesje odwołane).' : 'Konto odblokowane.');
            setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, blocked: !user.blocked } : u)));
        } catch {
            toast.error('Nie udało się zmienić blokady konta.');
        }
    };

    const toggleModerator = async (user) => {
        try {
            await adminService.setUserModerator(user.id, !user.moderator);
            toast.success(!user.moderator ? 'Nadano rolę moderatora.' : 'Odebrano rolę moderatora.');
            setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, moderator: !user.moderator } : u)));
        } catch {
            toast.error('Nie udało się zmienić roli moderatora.');
        }
    };

    if (loading) {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography variant="body2" align="center" sx={{ py: 4 }}>
                    Ładowanie użytkowników...
                </Typography>
            </Paper>
        );
    }

    if (error) {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography variant="body2" color="error.main" align="center" sx={{ py: 4 }}>
                    {error}
                </Typography>
                <Button variant="outlined" onClick={() => {
                    setError(null);
                }}>
                    Spróbuj ponownie
                </Button>
            </Paper>
        );
    }

    return (
        <Paper sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Lista kont mieszkańców. Blokada odwołuje aktywne sesje; usunięcie konta (WF-24 + RODO art. 17)
                anonimizuje dane osobowe — treści pozostają jako „Użytkownik usunięty”. Wszystkie operacje
                rejestrowane w dzienniku audytu.
            </Typography>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>ID</TableCell>
                        <TableCell>Email</TableCell>
                        <TableCell>Imię i nazwisko</TableCell>
                        <TableCell>Rola</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="right">Akcje</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {users.map((u) => (
                        <TableRow key={u.id} hover>
                            <TableCell>{u.id}</TableCell>
                            <TableCell>{u.email}</TableCell>
                            <TableCell>
                                {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                            </TableCell>
                            <TableCell>
                                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                                    <Chip size="small"
                                        label={u.admin ? 'Administrator' : (u.moderator ? 'Moderator' : 'Mieszkaniec')}
                                        color={u.admin ? 'error' : (u.moderator ? 'warning' : 'default')}
                                        sx={{ fontWeight: 800, fontSize: '0.65rem' }} />
                                    {u.verified && (
                                        <Chip size="small" label="Zweryfikowany"
                                            sx={{ fontWeight: 700, fontSize: '0.65rem' }} />
                                    )}
                                </Stack>
                            </TableCell>
                            <TableCell>
                                <Chip size="small"
                                    label={u.blocked ? 'Zablokowany' : 'Aktywny'}
                                    color={u.blocked ? 'error' : 'success'}
                                    sx={{ fontWeight: 700, fontSize: '0.65rem' }} />
                            </TableCell>
                            <TableCell align="right">
                                <Tooltip title={u.blocked ? 'Odblokuj konto' : 'Zablokuj konto (odwołuje sesje)'}>
                                    <span>
                                        <IconButton size="small" color={u.blocked ? 'success' : 'default'}
                                            aria-label={u.blocked ? 'Odblokuj konto' : 'Zablokuj konto'}
                                            onClick={() => toggleBlocked(u)}
                                            disabled={u.admin}>
                                            {u.blocked ? <BlockIcon fontSize="small" />
                                                : <CheckCircleOutlineIcon fontSize="small" />}
                                        </IconButton>
                                    </span>
                                </Tooltip>
                                <Tooltip title={u.moderator ? 'Odbierz rolę moderatora' : 'Nadaj rolę moderatora'}>
                                    <span>
                                        <IconButton size="small" color={u.moderator ? 'warning' : 'default'}
                                            aria-label={u.moderator ? 'Odbierz rolę moderatora' : 'Nadaj rolę moderatora'}
                                            onClick={() => toggleModerator(u)}
                                            disabled={u.admin || u.anonymized}>
                                            <ShieldOutlinedIcon fontSize="small" />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                                <Tooltip title="Usuń konto (RODO art. 17 — anonimizacja)">
                                    <span>
                                        <IconButton size="small" color="error"
                                            aria-label="Usuń konto"
                                            onClick={() => removeUser(u.id)} disabled={u.admin}>
                                            <DeleteOutlineIcon fontSize="small" />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </Paper>
    );
};

export default AdminPage;
