import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Paper, Typography, Box, Stack, TextField, MenuItem, Button, Table,
    TableHead, TableBody, TableRow, TableCell, TablePagination, Chip,
    Tooltip, IconButton, FormControl, InputLabel, Select, Alert,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';

/**
 * Dziennik audytu (Faza 4): przegląd niezmiennego logu zdarzeń wrażliwych
 * (RODO/audyt) z filtrami (działanie, aktor, cel, zakres czasu) i eksportem CSV.
 * Każdy eksport sam jest audytowany po stronie backendu.
 */

const ACTION_GROUPS = [
    { group: 'Wszystkie', actions: ['ALL'] },
    {
        group: 'Zgłoszenia',
        actions: ['COMPLAINT_STATUS_CHANGED', 'COMPLAINT_MANUAL_ROUTE', 'COMPLAINT_DELETED', 'COMPLAINT_ARCHIVED', 'COMPLAINT_DATA_PURGED'],
    },
    {
        group: 'Moderacja',
        actions: ['MODERATION_HIDE', 'MODERATION_RESTORE', 'MODERATION_DELETE', 'MODERATION_BAN', 'MODERATION_UNBAN', 'MODERATION_QUALIFICATION_ACCEPT', 'MODERATION_QUALIFICATION_OVERRIDE', 'MODERATION_LEVEL_DECISION', 'MODERATION_INITIATIVE_DECISION', 'MODERATION_REPORT_DECISION'],
    },
    {
        group: 'Konta i role',
        actions: ['USER_BLOCKED', 'USER_UNBLOCKED', 'USER_ROLE_GRANTED', 'USER_ROLE_REVOKED', 'USER_SELF_DELETED', 'USER_DELETED_BY_ADMIN'],
    },
    {
        group: 'Integracje i konfiguracja',
        actions: ['DEPARTMENT_CREATED', 'DEPARTMENT_UPDATED', 'DEPARTMENT_DELETED', 'DEPARTMENT_API_KEY_GENERATED', 'DEPARTMENT_CREDENTIALS_SET', 'DEPARTMENT_CREDENTIALS_CLEARED', 'ROUTING_RULES_UPDATED', 'COMMUNITY_PARAMS_UPDATED', 'COMMUNITY_POLICY_UPDATED'],
    },
    {
        group: 'Eksporty i retencja',
        actions: ['COMPLAINTS_CSV_EXPORTED', 'AUDIT_LOG_EXPORTED', 'USER_DATA_EXPORTED', 'DATA_LIFECYCLE_ARCHIVE', 'DATA_LIFECYCLE_PURGE'],
    },
];

const ROLE_COLORS = {
    ADMIN: 'error',
    MODERATOR: 'warning',
    OFFICER: 'info',
    SYSTEM: 'default',
    USER: 'success',
};

/** Czytelna etykieta działania: COMPLAINT_STATUS_CHANGED → COMPLAINT STATUS CHANGED. */
const actionLabel = (action) => (action || '').replaceAll('_', ' ');

const formatMetadata = (json) => {
    if (!json) return '—';
    try {
        const parsed = JSON.parse(json);
        const entries = Object.entries(parsed);
        if (entries.length === 0) return '—';
        return entries.map(([k, v]) => `${k}: ${v === null ? '—' : v}`).join(' · ');
    } catch {
        return json;
    }
};

const AdminAuditTab = () => {
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [totalElements, setTotalElements] = useState(0);

    const [actionFilter, setActionFilter] = useState('ALL');
    const [actorId, setActorId] = useState('');
    const [targetType, setTargetType] = useState('');
    const [targetId, setTargetId] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const filters = useMemo(() => ({
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        actorId: actorId || undefined,
        targetType: targetType || undefined,
        targetId: targetId || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
    }), [actionFilter, actorId, targetType, targetId, fromDate, toDate]);

    const fetchEntries = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await adminService.getAuditLog(filters, page, rowsPerPage);
            setEntries(data.content || []);
            setTotalElements(data.totalElements ?? (data.content || []).length);
        } catch (err) {
            setError('Nie udało się pobrać dziennika audytu.');
            console.error('Error fetching audit log:', err);
        } finally {
            setLoading(false);
        }
    }, [filters, page, rowsPerPage]);

    useEffect(() => {
        // setTimeout: pobranie nie jest synchroniczne z renderem (react-hooks/set-state-in-effect)
        const timer = setTimeout(fetchEntries, 0);
        return () => clearTimeout(timer);
    }, [fetchEntries]);

    const changePage = (_, value) => setPage(value);
    const changeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleExport = async () => {
        try {
            const response = await adminService.exportAuditCSV(filters);
            const blob = response instanceof Blob
                ? response
                : new Blob([response], { type: 'text/csv;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `dziennik-audytu_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success('Dziennik audytu wyeksportowany (operacja zapisana w logu).');
        } catch {
            toast.error('Nie udało się wyeksportować dziennika audytu.');
        }
    };

    return (
        <Paper sx={{ p: 3, borderRadius: '16px' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
                <Box>
                    <Typography variant="h6" component="h2" fontWeight={800}>
                        Dziennik audytu
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Niezmienny zapis zdarzeń wrażliwych (RODO): statusy zgłoszeń, moderacja,
                        blokady i role, klucze API, konfiguracja, eksporty i retencja danych.
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <IconButton onClick={fetchEntries} aria-label="Odśwież dziennik audytu">
                        <RefreshIcon />
                    </IconButton>
                    <Button
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={handleExport}
                        sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
                    >
                        Eksport CSV
                    </Button>
                </Stack>
            </Stack>

            {/* Filtry */}
            <Box
                component="section"
                aria-label="Filtry dziennika audytu"
                sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                    gap: 2,
                    mb: 2,
                }}
            >
                <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel id="audit-action-label">Działanie</InputLabel>
                    <Select
                        labelId="audit-action-label"
                        value={actionFilter}
                        label="Działanie"
                        onChange={(e) => { setActionFilter(e.target.value); setPage(0); }}
                    >
                        {ACTION_GROUPS.map((group) => [
                            <MenuItem key={`${group.group}-header`} disabled sx={{ fontWeight: 800 }}>
                                {group.group}
                            </MenuItem>,
                            group.actions.map((a) => (
                                <MenuItem key={a} value={a}>{actionLabel(a)}</MenuItem>
                            )),
                        ])}
                    </Select>
                </FormControl>
                <TextField
                    size="small"
                    label="ID aktora"
                    type="number"
                    value={actorId}
                    onChange={(e) => { setActorId(e.target.value); setPage(0); }}
                />
                <TextField
                    size="small"
                    label="Typ celu (np. COMPLAINT, USER)"
                    value={targetType}
                    onChange={(e) => { setTargetType(e.target.value.toUpperCase()); setPage(0); }}
                />
                <TextField
                    size="small"
                    label="ID celu"
                    value={targetId}
                    onChange={(e) => { setTargetId(e.target.value); setPage(0); }}
                />
                <TextField
                    size="small"
                    label="Od (ISO, np. 2026-11-01T00:00)"
                    value={fromDate}
                    onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
                />
                <TextField
                    size="small"
                    label="Do (ISO, np. 2026-11-30T23:59)"
                    value={toDate}
                    onChange={(e) => { setToDate(e.target.value); setPage(0); }}
                />
            </Box>

            {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>Data</TableCell>
                        <TableCell>Działanie</TableCell>
                        <TableCell>Aktor</TableCell>
                        <TableCell>Cel</TableCell>
                        <TableCell>Szczegóły</TableCell>
                        <TableCell>Hash IP</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {loading && (
                        <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                                Ładowanie dziennika audytu…
                            </TableCell>
                        </TableRow>
                    )}
                    {!loading && entries.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                                Brak wpisów spełniających kryteria.
                            </TableCell>
                        </TableRow>
                    )}
                    {!loading && entries.map((entry) => (
                        <TableRow key={entry.id} hover>
                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                {entry.timestamp ? new Date(entry.timestamp).toLocaleString('pl-PL') : '—'}
                            </TableCell>
                            <TableCell>
                                <Tooltip title={entry.action} arrow>
                                    <Typography sx={{ fontSize: '0.75rem', fontWeight: 700 }}>
                                        {actionLabel(entry.action)}
                                    </Typography>
                                </Tooltip>
                            </TableCell>
                            <TableCell>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <Chip
                                        size="small"
                                        color={ROLE_COLORS[entry.actorRole] || 'default'}
                                        label={entry.actorRole || '—'}
                                        sx={{ fontWeight: 800, fontSize: '0.65rem' }}
                                    />
                                    {entry.actorId != null && (
                                        <Typography variant="caption" color="text.secondary">
                                            #{entry.actorId}
                                        </Typography>
                                    )}
                                </Stack>
                            </TableCell>
                            <TableCell>
                                {entry.targetType
                                    ? `${entry.targetType}${entry.targetId ? ` #${entry.targetId}` : ''}`
                                    : '—'}
                            </TableCell>
                            <TableCell sx={{ maxWidth: 340 }}>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ wordBreak: 'break-word', display: 'block' }}
                                >
                                    {formatMetadata(entry.metadataJson)}
                                </Typography>
                            </TableCell>
                            <TableCell>
                                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                    {entry.ipHash ? `${entry.ipHash.slice(0, 8)}…` : '—'}
                                </Typography>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            <TablePagination
                component="div"
                count={totalElements}
                page={page}
                onPageChange={changePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={changeRowsPerPage}
                rowsPerPageOptions={[10, 25, 50, 100]}
                labelRowsPerPage="Wierszy na stronie:"
                labelDisplayedRows={({ from, to, count }) => `${from}–${to} z ${count}`}
            />
        </Paper>
    );
};

export default AdminAuditTab;
