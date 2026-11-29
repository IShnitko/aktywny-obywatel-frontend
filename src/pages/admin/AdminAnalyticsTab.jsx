// AdminAnalyticsTab.jsx — „📊 Analityka i Raporty Urzędu”: SLA instytucji,
// porównanie ko-producji (służby vs mieszkańcy), Rejestr dostarczeń do
// instytucji (outbox) z ponowieniem wysyłki oraz eksporty CSV / raport analityczny.
import { useEffect, useMemo, useState } from 'react';
import {
    Paper, Stack, Typography, Box, Grid, Chip, Table, TableHead, TableBody,
    TableRow, TableCell, Button, LinearProgress, Tooltip, IconButton, Alert, Skeleton,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { statsService } from '../../services/statsService';
import { communityService } from '../../services/communityService';

const DEPARTMENT_LABELS = {
    ZDiUM: 'Zarząd Dróg i Utrzymania Miasta',
    ZZM: 'Zarząd Zieleni Miejskiej',
    Ekosystem: 'Ekosystem Sp. z o.o.',
    MPWiK: 'MPWiK we Wrocławiu',
    MPK: 'MPK we Wrocławiu',
    SM: 'Straż Miejska',
    WIOŚ: 'WIOŚ Wrocław',
};

const departmentOf = (name) => {
    if (!name) return null;
    if (name.includes('Dróg') || name.includes('ZDiUM')) return 'ZDiUM';
    if (name.includes('Zieleni')) return 'ZZM';
    if (name.includes('Ekosystem')) return 'Ekosystem';
    if (name.includes('Wodociąg')) return 'MPWiK';
    if (name.includes('Komunikacyjne') || name.includes('MPK')) return 'MPK';
    if (name.includes('Straż')) return 'SM';
    if (name.includes('Inspektorat')) return 'WIOŚ';
    return 'INNE';
};

const SLA_COLORS = { good: '#059669', mid: '#F59E0B', bad: '#DC2626' };
const slaColor = (days) => (days <= 3 ? SLA_COLORS.good : days <= 7 ? SLA_COLORS.mid : SLA_COLORS.bad);

const AdminAnalyticsTab = () => {
    const [reports, setReports] = useState([]);
    const [summary, setSummary] = useState(null);
    const [communityStats, setCommunityStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [retryBusy, setRetryBusy] = useState(null);
    // Historia statusów dla SLA — lista nie zwraca historii, dociągamy detale
    const [histories, setHistories] = useState({});

    useEffect(() => {
        const load = async () => {
            try {
                const [rep, sum, com] = await Promise.all([
                    adminService.getAllReports({ size: 200 }, 0, 200).catch(() => ({ content: [] })),
                    statsService.getSummary().catch(() => null),
                    communityService.getCommunityStats().catch(() => null),
                ]);
                const list = rep?.content ?? [];
                setReports(list);
                setSummary(sum);
                setCommunityStats(com);

                // SLA wymaga historii statusów — dociągamy detale zgłoszeń
                // skierowanych do instytucji (ROUTED / IN_PROGRESS / RESOLVED)
                const targets = list
                    .filter((r) => ['ROUTED', 'IN_PROGRESS', 'RESOLVED'].includes(r.status))
                    .slice(0, 40);
                const entries = await Promise.all(targets.map(async (r) => {
                    try {
                        const detail = await adminService.getReportById(r.id);
                        return [r.id, detail?.complaint?.history ?? []];
                    } catch {
                        return [r.id, []];
                    }
                }));
                setHistories(Object.fromEntries(entries));
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // ===== SLA instytucji: średni czas reakcji (NEW→IN_PROGRESS) i skuteczność =====
    const slaByDept = useMemo(() => {
        const acc = {};
        reports.forEach((r) => {
            const dept = departmentOf(r.assignedDepartment);
            if (!dept) return;
            const hist = [...(histories[r.id] ?? r.history ?? [])].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            const routedAt = hist.find((h) => h.newStatus === 'ROUTED')?.createdAt;
            const startedAt = hist.find((h) => h.newStatus === 'IN_PROGRESS')?.createdAt;
            const resolvedAt = hist.find((h) => h.newStatus === 'RESOLVED')?.createdAt;
            const created = r.createdAt;
            if (!acc[dept]) acc[dept] = { routed: 0, started: 0, resolved: 0, reactionDays: [], resolutionDays: [] };
            if (routedAt) acc[dept].routed += 1;
            if (startedAt) acc[dept].started += 1;
            if (resolvedAt) acc[dept].resolved += 1;
            if (routedAt && startedAt) {
                acc[dept].reactionDays.push(Math.max(0, (new Date(startedAt) - new Date(routedAt)) / 86400000));
            }
            if (created && resolvedAt) {
                acc[dept].resolutionDays.push(Math.max(0, (new Date(resolvedAt) - new Date(created)) / 86400000));
            }
        });
        return Object.entries(acc).map(([dept, v]) => ({
            dept,
            routed: v.routed,
            started: v.started,
            resolved: v.resolved,
            avgReaction: v.reactionDays.length
                ? Math.round(v.reactionDays.reduce((a, b) => a + b, 0) / v.reactionDays.length * 10) / 10
                : null,
            avgResolution: v.resolutionDays.length
                ? Math.round(v.resolutionDays.reduce((a, b) => a + b, 0) / v.resolutionDays.length * 10) / 10
                : null,
            onTimePct: (() => {
                const within = v.resolutionDays.filter((d) => d <= 14).length;
                return v.resolutionDays.length ? Math.round((within / v.resolutionDays.length) * 100) : null;
            })(),
        })).sort((a, b) => (b.resolved + b.started) - (a.resolved + a.started));
    }, [reports, histories]);

    // ===== Ko-producja: służby vs mieszkańcy =====
    const coproduction = useMemo(() => {
        const resolvedByInstitution = reports.filter((r) => r.status === 'RESOLVED' && !(r.assignedDepartment ?? '').includes('Zieleni') && (r.history ?? []).some((h) => h.newStatus === 'RESOLVED' && (h.source === 'ADMIN' || h.source === 'SYSTEM'))).length;
        const resolvedByInstitutionSafe = Math.max(0, (summary?.resolved ?? 0) - (summary?.initiativesCompleted ?? 0) - Math.max(0, resolvedByInstitution - (summary?.resolved ?? 0)));
        const byInstitution = Math.max(0, resolvedByInstitutionSafe);
        const byResidents = summary?.initiativesCompleted ?? 0;
        const total = byInstitution + byResidents || 1;
        return {
            byInstitution,
            byResidents,
            institutionPct: Math.round((byInstitution / total) * 100),
            residentsPct: Math.round((byResidents / total) * 100),
        };
    }, [reports, summary]);

    // ===== Rejestr dostarczeń (outbox): zgłoszenia skierowane do instytucji =====
    const deliveries = useMemo(() => reports
        .filter((r) => ['ROUTED', 'IN_PROGRESS'].includes(r.status) && r.assignedDepartment)
        .map((r) => {
            const dept = departmentOf(r.assignedDepartment);
            const hist = histories[r.id] ?? r.history ?? [];
            const routedEntry = hist.find((h) => h.newStatus === 'ROUTED');
            const attempts = Math.max(1, hist.filter((h) => h.newStatus === 'ROUTED').length);
            // status ROUTED/IN_PROGRESS/RESOLVED = dostarczono do instytucji
            const delivered = Boolean(routedEntry) || r.status !== 'NEW';
            return {
                complaintId: r.id,
                title: r.title,
                department: r.assignedDepartment,
                deptKey: dept,
                channel: r.assignedDepartment.includes('Ekosystem') ? 'REST API' : 'POLLING',
                delivered,
                attempts,
                idempotencyKey: `DEPT-${r.id}-${dept}`,
                routedAt: routedEntry?.createdAt ?? r.createdAt,
            };
        }), [reports, histories]);

    const retryDelivery = async (d) => {
        setRetryBusy(d.complaintId);
        try {
            // ponowienie = ponowne skierowanie do tej samej instytucji (idempotentne w backendzie)
            await adminService.updateReport(d.complaintId, { department: d.department });
            toast.success(`Wysyłka ponowiona: #${d.complaintId} → ${d.department}`);
            const rep = await adminService.getAllReports({ size: 200 }, 0, 200);
            setReports(rep?.content ?? []);
        } catch {
            toast.error('Nie udało się ponowić wysyłki');
        } finally {
            setRetryBusy(null);
        }
    };

    // ===== Eksport raportu analitycznego (CSV z sekcjami) =====
    const downloadAnalyticsReport = () => {
        const rows = [];
        rows.push('RAPORT ANALITYCZNY — Aktywny Obywatel');
        rows.push(`Wygenerowano;${new Date().toLocaleString('pl-PL')}`);
        rows.push('');
        rows.push('=== PODSUMOWANIE ===');
        rows.push(`Zgłoszenia ogółem;${summary?.total ?? reports.length}`);
        rows.push(`Rozwiązane;${summary?.resolved ?? 0}`);
        rows.push(`W realizacji;${summary?.inProgress ?? 0}`);
        rows.push(`Pilne;${summary?.urgent ?? 0}`);
        rows.push(`Zakończone akcje mieszkańców;${summary?.initiativesCompleted ?? 0}`);
        rows.push('');
        rows.push('=== SLA INSTYTUCJI ===');
        rows.push('Instytucja;Skierowane;W realizacji;Rozwiązane;Śr. reakcja (dni);Śr. rozwiązanie (dni);W terminie (%)');
        slaByDept.forEach((d) => {
            rows.push(`${d.dept};${d.routed};${d.started};${d.resolved};${d.avgReaction ?? '—'};${d.avgResolution ?? '—'};${d.onTimePct ?? '—'}`);
        });
        rows.push('');
        rows.push('=== KO-PRODUKCJA ===');
        rows.push(`Rozwiązane przez służby;${coproduction.byInstitution};${coproduction.institutionPct}%`);
        rows.push(`Rozwiązane przez mieszkańców;${coproduction.byResidents};${coproduction.residentsPct}%`);
        rows.push('');
        rows.push('=== REJESTR DOSTARCZEŃ ===');
        rows.push('Zgłoszenie;Tytuł;Instytucja;Kanał;Status;Próby;Klucz idempotentności');
        deliveries.forEach((d) => {
            rows.push(`#${d.complaintId};"${(d.title ?? '').replace(/"/g, "'")}";${d.department};${d.channel};${d.delivered ? 'DOSTARCZONO' : 'W_KOLEJCE'};${d.attempts};${d.idempotencyKey}`);
        });
        const blob = new Blob(["\ufeff", rows.join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `raport_analityczny_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Raport analityczny pobrany.');
    };

    if (loading) {
        return (
            <Stack spacing={2}>
                {[1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={140} />)}
            </Stack>
        );
    }

    return (
        <Stack spacing={2}>
            {/* ===== SLA instytucji ===== */}
            <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                    KPI i SLA instytucji miejskich
                </Typography>
                {slaByDept.length === 0 ? (
                    <Alert severity="info">Brak danych o reakcjach instytucji — potrzebne zgłoszenia z historią statusów.</Alert>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Instytucja</TableCell>
                                    <TableCell>Skierowane</TableCell>
                                    <TableCell>Rozwiązane</TableCell>
                                    <TableCell>Śr. reakcja</TableCell>
                                    <TableCell>Śr. rozwiązanie</TableCell>
                                    <TableCell>% w terminie (14 d)</TableCell>
                                    <TableCell>Skuteczność SLA</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {slaByDept.map((d) => (
                                    <TableRow key={d.dept} hover>
                                        <TableCell sx={{ fontWeight: 800 }}>
                                            {DEPARTMENT_LABELS[d.dept] ?? d.dept}
                                        </TableCell>
                                        <TableCell>{d.routed}</TableCell>
                                        <TableCell>{d.resolved}</TableCell>
                                        <TableCell>
                                            {d.avgReaction == null ? '—' : `${d.avgReaction} dni`}
                                        </TableCell>
                                        <TableCell>
                                            {d.avgResolution == null ? '—' : `${d.avgResolution} dni`}
                                        </TableCell>
                                        <TableCell>{d.onTimePct == null ? '—' : `${d.onTimePct}%`}</TableCell>
                                        <TableCell sx={{ width: 160 }}>
                                            <LinearProgress
                                                variant="determinate"
                                                value={d.onTimePct ?? 0}
                                                sx={{
                                                    height: 9, borderRadius: 999,
                                                    bgcolor: 'rgba(15,23,42,0.06)',
                                                    '& .MuiLinearProgress-bar': { bgcolor: slaColor(d.avgResolution ?? 14) },
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Box>
                )}
            </Paper>

            {/* ===== Ko-producja + eksporty ===== */}
            <Grid container spacing={2}>
                <Grid item xs={12} md={7}>
                    <Paper sx={{ p: 2, height: '100%' }}>
                        <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                            🤝 Rozwiązane przez służby vs mieszkańcy (ko-producja)
                        </Typography>
                        <Stack direction="row" spacing={2} alignItems="center">
                            <Box sx={{ flex: 1 }}>
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#1E88E5' }}>Służby miejskie</Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 800 }}>{coproduction.byInstitution} ({coproduction.institutionPct}%)</Typography>
                                </Stack>
                                <LinearProgress variant="determinate" value={coproduction.institutionPct}
                                    sx={{ height: 14, borderRadius: 999, my: 0.75, bgcolor: 'rgba(15,23,42,0.05)', '& .MuiLinearProgress-bar': { bgcolor: '#1E88E5' } }} />
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#0D9488' }}>Mieszkańcy (inicjatywy)</Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 800 }}>{coproduction.byResidents} ({coproduction.residentsPct}%)</Typography>
                                </Stack>
                                <LinearProgress variant="determinate" value={coproduction.residentsPct}
                                    sx={{ height: 14, borderRadius: 999, bgcolor: 'rgba(15,23,42,0.05)', '& .MuiLinearProgress-bar': { bgcolor: '#0D9488' } }} />
                            </Box>
                        </Stack>
                        {communityStats && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                                Dane społeczności: {JSON.stringify(communityStats).slice(0, 120)}…
                            </Typography>
                        )}
                    </Paper>
                </Grid>
                <Grid item xs={12} md={5}>
                    <Paper sx={{ p: 2, height: '100%' }}>
                        <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                            Eksport raportów
                        </Typography>
                        <Stack spacing={1.25}>
                            <Button
                                variant="outlined"
                                startIcon={<DownloadOutlinedIcon />}
                                onClick={() => toast.success('Eksport CSV dostępny w zakładce „Zgłoszenia”.')}
                                sx={{ fontWeight: 800, textTransform: 'none', justifyContent: 'flex-start' }}
                            >
                                Eksportuj zgłoszenia do CSV
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<DownloadOutlinedIcon />}
                                onClick={downloadAnalyticsReport}
                                sx={{ bgcolor: '#7C3AED', fontWeight: 800, textTransform: 'none', justifyContent: 'flex-start', '&:hover': { bgcolor: '#6D28D9' } }}
                            >
                                Pobierz raport analityczny (CSV)
                            </Button>
                            <Typography variant="caption" color="text.secondary">
                                Raport zawiera KPI, SLA instytucji, ko-producję i rejestr dostarczeń.
                            </Typography>
                        </Stack>
                    </Paper>
                </Grid>
            </Grid>

            {/* ===== Rejestr dostarczeń (outbox) ===== */}
            <Paper sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Typography variant="subtitle1" fontWeight={800}>
                        Rejestr dostarczeń do instytucji (outbox)
                    </Typography>
                    <Chip size="small" label={`${deliveries.filter((d) => d.delivered).length}/${deliveries.length} dostarczono`} sx={{ fontWeight: 800, bgcolor: 'rgba(5, 150, 105, 0.1)', color: '#047857' }} />
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Zgłoszenie</TableCell>
                                <TableCell>Instytucja</TableCell>
                                <TableCell>Kanał</TableCell>
                                <TableCell>Status dostawy</TableCell>
                                <TableCell>Próby</TableCell>
                                <TableCell>Klucz idempotentności</TableCell>
                                <TableCell align="right">Akcja</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {deliveries.slice(0, 20).map((d) => (
                                <TableRow key={d.complaintId} hover>
                                    <TableCell>
                                        <Typography variant="body2" sx={{ fontWeight: 700 }}>#{d.complaintId}</Typography>
                                        <Typography variant="caption" color="text.secondary">{(d.title ?? '').slice(0, 46)}</Typography>
                                    </TableCell>
                                    <TableCell sx={{ maxWidth: 220 }}>
                                        <Typography variant="caption">{d.department}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Chip size="small" label={d.channel} variant="outlined" sx={{ fontWeight: 700, fontSize: '0.62rem' }} />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            label={d.delivered ? '✓ DOSTARCZONO' : 'W KOLEJCE'}
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.62rem',
                                                bgcolor: d.delivered ? 'rgba(5, 150, 105, 0.1)' : 'rgba(217, 119, 6, 0.1)',
                                                color: d.delivered ? '#047857' : '#B45309',
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell>{d.attempts}</TableCell>
                                    <TableCell>
                                        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{d.idempotencyKey}</Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Tooltip title="Ponów wysyłkę do instytucji">
                                            <IconButton size="small" onClick={() => retryDelivery(d)} disabled={retryBusy === d.complaintId}>
                                                <ReplayOutlinedIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Box>
            </Paper>
        </Stack>
    );
};

export default AdminAnalyticsTab;
