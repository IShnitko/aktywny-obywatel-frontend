// AdminInitiativesTab.jsx — GŁÓWNA zakładka panelu: „Inicjatywy mieszkańców”.
// Szybkie filtry-zakładki z licznikami (Oczekujące / Głosowanie / Realizacja /
// Do weryfikacji raportu / Wszystkie), karty z podglądem planu (gdzie, kiedy,
// ile osób) i AKCJAMI W 1 KLIK prosto z listy. Dane z adminCacheStore (0 ms).
import { useMemo, useState } from 'react';
import {
    Box, Stack, Typography, Paper, Chip, Button, Tabs, Tab, Alert, Tooltip,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, Skeleton, Link,
} from '@mui/material';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import ReportPhoto from '../../components/Common/ReportPhoto';
import { loadLifecycle, saveLifecycle, STAGES } from '../../utils/initiativeLifecycle';
import { useLifecycleVersion } from '../../hooks/useLifecycleVersion';
import { communityService } from '../../services/communityService';
import { adminService } from '../../services/adminService';
import { patchReport } from '../../services/adminCacheStore';
import { useLanguage } from '../../i18n/LanguageContext';

const H = (hours) => hours * 3600 * 1000;

const STAGE_GROUPS = {
    pending: 'Oczekujące na zgodę',
    voting: 'Trwa głosowanie',
    active: 'W realizacji / Zbieranie uczestników',
    verify: 'Do weryfikacji raportu',
    all: 'Wszystkie inicjatywy',
};

/** Etap inicjatywy na podstawie maszyny stanów (localStorage) — to samo źródło
 *  prawdy, z którego korzysta karta zgłoszenia i /inicjatywy. */
const stageOf = (complaintId) => loadLifecycle(complaintId);

const AdminInitiativesTab = ({ reports, communityIds }) => {
    const { tCategory } = useLanguage();
    const navigate = useNavigate();
    // Reaktywność cyklu życia: każde saveLifecycle() podnosi wersję → klasyfikacja
    // i liczników filtrów przeliczają się natychmiast (bez „Odśwież dane").
    const lifecycleVersion = useLifecycleVersion();
    const [filter, setFilter] = useState('pending');
    const [busyId, setBusyId] = useState(null);
    const [objectionFor, setObjectionFor] = useState(null); // complaint obj
    const [objectionReason, setObjectionReason] = useState('');

    // ---------- klasyfikacja zgłoszeń ----------
    const items = useMemo(() => {
        return reports
            .map((r) => ({ report: r, life: stageOf(r.id) }))
            .filter(({ life }) => life.stage !== STAGES.NONE);
    }, [reports, lifecycleVersion]);

    const buckets = useMemo(() => {
        const b = { pending: [], voting: [], active: [], verify: [], all: [...items] };
        items.forEach(({ report, life }) => {
            if (life.stage === STAGES.PENDING_ADMIN_APPROVAL) b.pending.push({ report, life });
            else if (life.stage === STAGES.VOTING_ACTIVE) b.voting.push({ report, life });
            else if ([STAGES.APPROVED_EVENT].includes(life.stage)) {
                // Do weryfikacji: raport dodany (COMPLETED), a zgłoszenie wciąż nie-RESOLVED
                if (report.status !== 'RESOLVED') b.verify.push({ report, life });
                b.active.push({ report, life });
            }
        });
        return b;
    }, [items]);

    const counts = useMemo(() => ({
        pending: buckets.pending.length,
        voting: buckets.voting.length,
        active: buckets.active.length,
        verify: buckets.verify.length,
        all: buckets.all.length,
    }), [buckets]);

    const list = buckets[filter] ?? [];

    // ---------- akcje 1-klik (optimistic: localStorage + patchReport) ----------
    const approveProposal = async ({ report, life }) => {
        setBusyId(report.id);
        try {
            await communityService.startConsultation(report.id).catch(() => {});
            const next = { ...life, stage: STAGES.VOTING_ACTIVE, votes: { tak: 0, nie: 0 } };
            saveLifecycle(report.id, next);
            patchReport(report.id, { __lifecycle: next.stage });
            toast.success(`Zatwierdzono — głosowanie otwarte (#${report.id})`);
            setBusyId(null);
        } catch {
            setBusyId(null);
            toast.error('Nie udało się otworzyć głosowania');
        }
    };

    const rejectProposal = async ({ report, life }) => {
        setBusyId(report.id);
        try {
            saveLifecycle(report.id, {
                ...life,
                stage: STAGES.REJECTED,
                rejectedReason: 'Propozycja odrzucona przez urząd / administratora.',
            });
            patchReport(report.id, { __lifecycle: STAGES.REJECTED });
            toast.success(`Propozycję odrzucono (#${report.id})`);
        } finally {
            setBusyId(null);
        }
    };

    const forceApprove = async ({ report, life }) => {
        setBusyId(report.id);
        try {
            await communityService.acceptQualification(report.id).catch(() => {});
            saveLifecycle(report.id, {
                ...life,
                stage: STAGES.APPROVED_EVENT,
                closedReason: 'approved',
                checkInCode: life.checkInCode || String(Math.floor(100000 + Math.random() * 900000)),
            });
            patchReport(report.id, { __lifecycle: STAGES.APPROVED_EVENT });
            toast.success(`Kwalifikacja zatwierdzona — akcja wystartowała (#${report.id})`);
        } finally {
            setBusyId(null);
        }
    };

    const submitObjection = async () => {
        if (!objectionFor) return;
        const { report, life } = objectionFor;
        if (!objectionReason.trim()) {
            toast.error('Podaj uzasadnienie sprzeciwu');
            return;
        }
        setBusyId(report.id);
        try {
            await communityService.startConsultation(report.id).catch(() => {});
            saveLifecycle(report.id, {
                ...life,
                stage: STAGES.REJECTED,
                rejectedReason: `Sprzeciw instytucji: ${objectionReason.trim()}`,
            });
            patchReport(report.id, { __lifecycle: STAGES.REJECTED });
            toast.success('Sprzeciw instytucji zapisany');
            setObjectionFor(null);
            setObjectionReason('');
        } finally {
            setBusyId(null);
        }
    };

    const verifyReport = async ({ report, life }) => {
        setBusyId(report.id);
        try {
            if (life.backendInitiativeId) {
                await communityService.verifyReport(life.backendInitiativeId, true).catch(() => {});
            }
            await adminService.updateReportStatus(report.id, 'RESOLVED',
                'Raport inicjatywy mieszkańców zweryfikowany przez urząd.');
            patchReport(report.id, { status: 'RESOLVED' });
            toast.success(`Raport zweryfikowany — zgłoszenie ROZWIĄZANE (#${report.id})`);
        } catch {
            toast.error('Nie udało się zweryfikować raportu');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <Stack spacing={2}>
            {/* ---------- Filtry-zakładki z licznikami ---------- */}
            <Paper sx={{ p: 1, borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Tabs
                    value={filter}
                    onChange={(_, v) => setFilter(v)}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 44 } }}
                >
                    {Object.entries(STAGE_GROUPS).map(([key, label]) => (
                        <Tab
                            key={key}
                            value={key}
                            label={(
                                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                                    {label}
                                    <Chip
                                        size="small"
                                        label={counts[key]}
                                        sx={{
                                            fontWeight: 800, minWidth: 22, height: 20, fontSize: '0.68rem',
                                            bgcolor: filter === key ? 'rgba(255,255,255,0.25)' : 'rgba(15,23,42,0.06)',
                                            color: filter === key ? '#fff' : 'var(--text-secondary)',
                                        }}
                                    />
                                </Box>
                            )}
                            icon={
                                key === 'pending' ? <PendingActionsOutlinedIcon />
                                    : key === 'voting' ? <HowToVoteOutlinedIcon />
                                        : key === 'active' ? <GroupsOutlinedIcon />
                                            : key === 'verify' ? <RateReviewOutlinedIcon />
                                                : <ListAltOutlinedIcon />
                            }
                            iconPosition="start"
                        />
                    ))}
                </Tabs>
            </Paper>

            {/* ---------- Lista kart inicjatyw ---------- */}
            {list.length === 0 ? (
                <Alert severity="info">{STAGE_GROUPS[filter]} — brak pozycji w tej kategorii.</Alert>
            ) : (
                <Stack spacing={1.5}>
                    {list.map(({ report, life }) => {
                        const p = life.proposal;
                        return (
                            <Paper key={report.id} sx={{
                                p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)',
                                display: 'flex', gap: 2, alignItems: 'flex-start',
                                flexDirection: { xs: 'column', md: 'row' },
                            }}>
                                {/* Miniatura */}
                                <Box sx={{ width: { xs: '100%', md: 180 }, flexShrink: 0, borderRadius: '12px', overflow: 'hidden' }}>
                                    <ReportPhoto report={report} height={110} zoom={false} />
                                </Box>

                                {/* Treść */}
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: 'var(--text-secondary)' }}>
                                            #{report.id}
                                        </Typography>
                                        <Chip
                                            size="small"
                                            label={STAGE_GROUPS[filter] === 'Wszystkie inicjatywy' ? (life.stage || '—') : STAGE_GROUPS[filter]}
                                            sx={{ fontWeight: 800, fontSize: '0.62rem', height: 20, bgcolor: 'rgba(20, 184, 166, 0.12)', color: 'var(--accent-turquoise-hover)' }}
                                        />
                                        <Chip size="small" variant="outlined" label={tCategory(report.category)} sx={{ height: 20, fontSize: '0.62rem' }} />
                                    </Stack>
                                    <Typography variant="body1" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                                        {p?.title ?? report.title}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                                        Autor: {p?.organizerName ?? report.author?.firstName ?? '—'}
                                        {report.assignedDepartment ? ` · instytucja: ${report.assignedDepartment}` : ''}
                                    </Typography>

                                    {/* Plan: gdzie, kiedy, ile osób */}
                                    {p && (
                                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                                            <Chip size="small" icon={<GroupsOutlinedIcon />} label={`${p.participants} osób`} sx={{ fontWeight: 700, height: 22 }} />
                                            {p.place && <Chip size="small" label={p.place} sx={{ fontWeight: 600, height: 22, maxWidth: 260 }} />}
                                            {p.dateTime && (
                                                <Chip
                                                    size="small"
                                                    icon={<CampaignOutlinedIcon />}
                                                    label={new Date(p.dateTime).toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })}
                                                    sx={{ fontWeight: 600, height: 22 }}
                                                />
                                            )}
                                        </Stack>
                                    )}
                                    {p?.plan && (
                                        <Typography variant="caption" sx={{
                                            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden', color: 'var(--text-secondary)', mt: 0.75, lineHeight: 1.5,
                                        }}>
                                            {p.plan}
                                        </Typography>
                                    )}
                                </Box>

                                {/* Akcje 1-klik */}
                                <Stack spacing={0.75} sx={{ flexShrink: 0, width: { xs: '100%', md: 260 } }}>
                                    {life.stage === STAGES.PENDING_ADMIN_APPROVAL && (
                                        <>
                                            <Button
                                                size="small" variant="contained" color="success"
                                                startIcon={<CheckCircleOutlineIcon />}
                                                disabled={busyId === report.id}
                                                onClick={() => approveProposal({ report, life })}
                                                sx={{ fontWeight: 800, textTransform: 'none' }}
                                            >
                                                Zatwierdź i otwórz głosowanie
                                            </Button>
                                            <Button
                                                size="small" variant="outlined" color="error"
                                                startIcon={<CancelOutlinedIcon />}
                                                disabled={busyId === report.id}
                                                onClick={() => rejectProposal({ report, life })}
                                                sx={{ fontWeight: 700, textTransform: 'none' }}
                                            >
                                                Odrzuć propozycję
                                            </Button>
                                        </>
                                    )}

                                    {life.stage === STAGES.VOTING_ACTIVE && (
                                        <>
                                            <Button
                                                size="small" variant="contained" color="success"
                                                startIcon={<CheckCircleOutlineIcon />}
                                                disabled={busyId === report.id}
                                                onClick={() => forceApprove({ report, life })}
                                                sx={{ fontWeight: 800, textTransform: 'none' }}
                                            >
                                                Zatwierdź kwalifikację
                                            </Button>
                                            <Button
                                                size="small" variant="outlined" color="warning"
                                                startIcon={<GavelOutlinedIcon />}
                                                disabled={busyId === report.id}
                                                onClick={() => setObjectionFor({ report, life })}
                                                sx={{ fontWeight: 700, textTransform: 'none' }}
                                            >
                                                Zgłoś sprzeciw Urzędu
                                            </Button>
                                        </>
                                    )}

                                    {[STAGES.APPROVED_EVENT].includes(life.stage) && report.status !== 'RESOLVED' && (
                                        <Button
                                            size="small" variant="contained" color="success"
                                            startIcon={<RateReviewOutlinedIcon />}
                                            disabled={busyId === report.id}
                                            onClick={() => verifyReport({ report, life })}
                                            sx={{ fontWeight: 800, textTransform: 'none' }}
                                        >
                                            Zweryfikuj raport końcowy
                                        </Button>
                                    )}

                                    <Link href={`/zgloszenie/${report.id}`} underline="none"
                                        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontWeight: 700, fontSize: '0.78rem', color: 'var(--text-navy)', justifyContent: 'center' }}>
                                        Otwórz szczegóły zgłoszenia <OpenInNewOutlinedIcon sx={{ fontSize: 14 }} />
                                    </Link>
                                </Stack>
                            </Paper>
                        );
                    })}
                </Stack>
            )}

            {/* ---------- Modal sprzeciwu ---------- */}
            <Dialog open={Boolean(objectionFor)} onClose={() => setObjectionFor(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>Sprzeciw instytucji</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        Sprzeciw blokuje inicjatywę i kieruje problem do pracy służb. Uzasadnienie
                        trafia do historii zgłoszenia.
                    </Typography>
                    <TextField
                        fullWidth multiline minRows={3}
                        label="Uzasadnienie (np. wymaga ciężkiego sprzętu, planowany remont)"
                        value={objectionReason}
                        onChange={(e) => setObjectionReason(e.target.value.slice(0, 300))}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setObjectionFor(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
                    <Button variant="contained" color="warning" onClick={submitObjection} disabled={busyId === objectionFor?.report?.id}>
                        Zapisz sprzeciw
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
};

export default AdminInitiativesTab;
