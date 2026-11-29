// AdminOfficerTab.jsx — „Strefa Urzędnika (Symulator instytucji)”: STREFA 1 —
// stanowisko pracy pracownika instytucji (ZDiUM, ZZM, MPWiK, Ekosystem, SM, MPK).
// Każdy kanał integracji (S7) ma własny przepływ pracy:
//  - REST_PULL  (ZDiUM)  — konsola systemu zewnętrznego: pobranie zgłoszeń kluczem
//                          X-Api-Key (GET /api/integration/complaints) i odesłanie
//                          statusu SŁOWNIKIEM ZEWNĘTRZNYM (POST /api/integration/status),
//  - REST_PUSH  (ZZM, MPWiK) — skrzynka zewnętrzna instytucji: sprawy dostarczone
//                          wywołaniem wychodzącym; status odsyłany WEBHOOKIEM
//                          w formacie własnym urzędu (mapowanie WF-85),
//  - EMAIL      (Ekosystem, SM, MPK) — odpowiedź e-mail przetwarzana ręcznie
//                          (zmiana statusu z oficjalną odpowiedzią).
// Dodatkowo: wnioski o samoorganizację (zatwierdzenie / sprzeciw, S4) oraz
// STREFA 2 — IntegrationInspector (rejestr dostarczeń, chaos engineering, webhooki).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircularProgress } from '@mui/material';
import {
    Box, Stack, Typography, Paper, Chip, Button, TextField, MenuItem,
    InputLabel, FormControl, Select, Alert, Tooltip, IconButton,
    Dialog, DialogTitle, DialogContent, DialogActions, Skeleton,
} from '@mui/material';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import toast from 'react-hot-toast';

import { useLanguage } from '../../i18n/LanguageContext';
import { adminService } from '../../services/adminService';
import { communityService } from '../../services/communityService';
import { integrationApi } from '../../services/integrationApi';
import { patchReport, invalidate } from '../../services/adminCacheStore';
import { loadLifecycle, saveLifecycle, STAGES } from '../../utils/initiativeLifecycle';
import { useLifecycleVersion } from '../../hooks/useLifecycleVersion';
import ReportPhoto from '../../components/Common/ReportPhoto';
import IntegrationInspector from './IntegrationInspector';

const CHANNEL_META = {
    REST_PULL: { color: '#0E7490', bg: 'rgba(14, 116, 144, 0.1)' },
    REST_PUSH: { color: '#4338CA', bg: 'rgba(67, 56, 202, 0.1)' },
    EMAIL: { color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.1)' },
};

const STATUS_LABELS = {
    NEW: 'Zgłoszone', ROUTED: 'Przekazane', IN_PROGRESS: 'W realizacji',
    RESOLVED: 'Rozwiązane', ARCHIVED: 'Zarchiwizowane',
};

// Ranga statusu kanonicznego — wyróżnik dozwolonych przejść (tylko naprzód, WF-85)
const STATUS_RANK = { NEW: 0, ROUTED: 1, IN_PROGRESS: 2, RESOLVED: 3, ARCHIVED: 4 };

/** Pierwszy kod zewnętrzny ze słownika, który NIE jest cofnięciem od bieżącego statusu. */
const firstForwardExternal = (dictionary, currentCanonical) => {
    const currentRank = STATUS_RANK[currentCanonical] ?? -1;
    return (Object.entries(dictionary || {}).find(([, mapped]) => (STATUS_RANK[mapped] ?? -1) >= currentRank) || [])[0] ?? '';
};

/** Przyjazny opis powodu odrzucenia z API (WF-85/88). */
const REASON_KEYS = {
    INVALID_TRANSITION: 'admin.officer.reasonInvalidTransition',
    UNKNOWN_EXTERNAL_STATUS: 'admin.officer.reasonUnknownStatus',
    NO_SUCH_CASE: 'admin.officer.reasonNoSuchCase',
};

const jsonBox = {
    m: 0, p: 1.25, borderRadius: '10px', bgcolor: '#0F172A', color: '#E2E8F0',
    fontSize: '0.66rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    overflowX: 'auto', maxHeight: 180, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
};

const AdminOfficerTab = ({ reports, defaultInstitution }) => {
    const { t } = useLanguage();
    const [institutions, setInstitutions] = useState([]);
    const [institution, setInstitution] = useState('');
    const [loading, setLoading] = useState(true);

    // Stanowisko pracy (STREFA 1)
    const [pullQueue, setPullQueue] = useState(null);     // ZDiUM: wynik GET /api/integration/complaints
    const [externalInbox, setExternalInbox] = useState(null); // ZZM/MPWiK: skrzynka zewnętrzna
    const [statusFor, setStatusFor] = useState(null);      // { kind, report|case, externalStatus, canonical, comment }
    const [sprzeciwFor, setSprzeciwFor] = useState(null);  // { complaintId, life }
    const [sprzeciwReason, setSprzeciwReason] = useState('');
    const [busy, setBusy] = useState(null);

    // Żywy inspektor JSON (współdzielony z IntegrationInspector)
    const [exchange, setExchange] = useState(null);
    const noteExchange = useCallback((request, response) => {
        setExchange({ request, response });
    }, []);

    // Instytucje + preselekcja z URL (?instytucja=ZZM)
    // Uwaga: `t` świadomie poza zależnościami — fallback bez providera (testy)
    // tworzy nową funkcję przy każdym renderze, co zapętlałoby efekt.
    useEffect(() => {
        let mounted = true;
        setLoading(true);
        integrationApi.getSimulator()
            .then((list) => {
                if (!mounted) return;
                const arr = Array.isArray(list) ? list : [];
                setInstitutions(arr);
                const wanted = (defaultInstitution || '').toUpperCase();
                if (wanted && arr.some((i) => i.code === wanted)) setInstitution(wanted);
            })
            .catch(() => toast.error(t('admin.officer.loadError')))
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultInstitution]);

    const selected = useMemo(
        () => institutions.find((i) => i.code === institution) || null,
        [institutions, institution],
    );

    // Reaktywność: wersja magazynu cyklu życia — każde saveLifecycle() ją podnosi,
    // więc lista wniosków przelicza się NATYCHMIAST po decyzji (bez odświeżania).
    const lifecycleVersion = useLifecycleVersion();

    // Wnioski o samoorganizację w kategoriach instytucji
    const initiativeRequests = useMemo(() => {
        if (!selected) return [];
        return reports
            .filter((r) => r.assignedDepartment === selected.name)
            .map((r) => ({ report: r, life: loadLifecycle(r.id) }))
            .filter(({ life }) => [STAGES.PENDING_ADMIN_APPROVAL, STAGES.VOTING_ACTIVE].includes(life.stage));
    }, [reports, selected, lifecycleVersion]);

    // Kolejka portalowa instytucji EMAIL (przetwarzanie odpowiedzi e-mail)
    const emailQueue = useMemo(() => {
        if (!selected) return [];
        return reports.filter((r) => r.assignedDepartment === selected.name && ['ROUTED', 'IN_PROGRESS'].includes(r.status));
    }, [reports, selected]);

    const refreshZone = useCallback(async (code) => {
        if (!code) return;
        const inst = institutions.find((i) => i.code === code);
        if (!inst) return;
        if (inst.channel === 'REST_PULL') {
            try {
                const data = await integrationApi.pullComplaints(inst.apiKey);
                setPullQueue(Array.isArray(data) ? data : []);
                noteExchange(
                    { method: 'GET', url: '/api/integration/complaints', headers: { 'X-Api-Key': inst.apiKey } },
                    { status: 200, count: Array.isArray(data) ? data.length : 0, body: data?.slice?.(0, 3) },
                );
            } catch (err) {
                setPullQueue([]);
                noteExchange(
                    { method: 'GET', url: '/api/integration/complaints', headers: { 'X-Api-Key': inst.apiKey } },
                    { status: err?.response?.status ?? 'ERROR', body: err?.response?.data ?? null },
                );
            }
        } else if (inst.channel === 'REST_PUSH') {
            try {
                const data = await integrationApi.getExternalInbox(code);
                setExternalInbox(Array.isArray(data) ? data : []);
            } catch {
                setExternalInbox([]);
            }
        }
    }, [institutions, noteExchange]);

    // Ładowanie strefy pracy po wyborze instytucji
    useEffect(() => {
        setPullQueue(null);
        setExternalInbox(null);
        if (institution) refreshZone(institution);
    }, [institution, refreshZone]);

    // ------------------------------------------------------------------
    // Kanał REST_PULL (ZDiUM): status słownikiem zewnętrznym przez X-Api-Key
    // ------------------------------------------------------------------
    const sendPullStatus = async () => {
        if (!statusFor || !selected) return;
        const { report, externalStatus, comment } = statusFor;
        setBusy(report.id);
        try {
            const result = await integrationApi.pushStatusByApiKey(selected.apiKey, {
                complaintId: report.id,
                externalStatus,
                comment: comment?.trim() || undefined,
                operatorName: `operator-${selected.code.toLowerCase()}`,
            });
            noteExchange(
                {
                    method: 'POST', url: '/api/integration/status',
                    headers: { 'X-Api-Key': selected.apiKey, 'Idempotency-Key': null },
                    body: { complaintId: report.id, externalStatus, comment },
                },
                { status: 200, mappedStatus: result.mappedStatus, accepted: result.accepted, reason: result.reason },
            );
            if (result.accepted) {
                patchReport(report.id, { status: result.mappedStatus });
                toast.success(`#${report.id}: ${externalStatus} → ${STATUS_LABELS[result.mappedStatus] ?? result.mappedStatus}`);
                setStatusFor(null);
                refreshZone(selected.code);
            } else {
                toast.error(`${t('admin.officer.rejected')}: ${REASON_KEYS[result.reason] ? t(REASON_KEYS[result.reason]) : result.reason}`);
            }
        } catch (err) {
            // 422 od systemu (odrzucenie WF-85) — pokazujemy konkretną przyczynę z odpowiedzi
            const reason = err?.response?.data?.reason;
            if (reason) {
                noteExchange(
                    {
                        method: 'POST', url: '/api/integration/status',
                        headers: { 'X-Api-Key': selected.apiKey },
                        body: { complaintId: report.id, externalStatus },
                    },
                    { status: err?.response?.status ?? 422, accepted: false, reason },
                );
                toast.error(`${t('admin.officer.rejected')}: ${REASON_KEYS[reason] ? t(REASON_KEYS[reason]) : reason}`);
            } else {
                toast.error(t('admin.officer.statusError'));
            }
        } finally {
            setBusy(null);
        }
    };

    // ------------------------------------------------------------------
    // Kanał REST_PUSH (ZZM / MPWiK): webhook w formacie własnym urzędu
    // ------------------------------------------------------------------
    const sendPushWebhook = async () => {
        if (!statusFor || !selected) return;
        const { extCase, externalStatus, comment } = statusFor;
        setBusy(extCase.id);
        try {
            const result = await integrationApi.sendExternalStatus(selected.code, extCase.id, {
                externalStatus,
                officialResponse: comment?.trim() || '',
                operatorName: `operator-${selected.code.toLowerCase()}`,
            });
            noteExchange(
                {
                    method: 'POST',
                    url: `/inbound/${selected.code.toLowerCase()} (webhook, format własny urzędu)`,
                    headers: { 'Content-Type': 'application/json' },
                    body: { externalCaseId: extCase.id, externalStatus, officialResponse: comment, operatorName: `operator-${selected.code.toLowerCase()}` },
                },
                { status: result.accepted ? 200 : 422, mappedStatus: result.mappedStatus, accepted: result.accepted, reason: result.reason },
            );
            if (result.accepted) {
                patchReport(extCase.complaintId, { status: result.mappedStatus });
                toast.success(`#${extCase.complaintId}: ${externalStatus} → ${STATUS_LABELS[result.mappedStatus] ?? result.mappedStatus}`);
                setStatusFor(null);
                refreshZone(selected.code);
            } else {
                toast.error(`${t('admin.officer.rejected')}: ${REASON_KEYS[result.reason] ? t(REASON_KEYS[result.reason]) : result.reason}`);
            }
        } catch (err) {
            const reason = err?.response?.data?.reason;
            if (reason) {
                noteExchange(
                    {
                        method: 'POST',
                        url: `/inbound/${selected.code.toLowerCase()} (webhook, format własny urzędu)`,
                        body: { externalCaseId: extCase.id, externalStatus },
                    },
                    { status: err?.response?.status ?? 422, accepted: false, reason },
                );
                toast.error(`${t('admin.officer.rejected')}: ${REASON_KEYS[reason] ? t(REASON_KEYS[reason]) : reason}`);
            } else {
                toast.error(t('admin.officer.statusError'));
            }
        } finally {
            setBusy(null);
        }
    };

    // ------------------------------------------------------------------
    // Kanał EMAIL: przetworzenie odpowiedzi urzędu (status kanoniczny)
    // ------------------------------------------------------------------
    const changeEmailStatus = async () => {
        if (!statusFor || !selected) return;
        const { report, canonical, comment } = statusFor;
        setBusy(report.id);
        try {
            await adminService.updateReportStatus(report.id, canonical, comment?.trim() || `Oficjalna odpowiedź ${selected.name} (kanał e-mail).`);
            patchReport(report.id, { status: canonical });
            toast.success(`#${report.id} — ${STATUS_LABELS[canonical]}`);
            noteExchange(
                { method: 'PUT', url: `/api/admin/complaints/${report.id}/status (przetworzenie odpowiedzi e-mail urzędu)` },
                { status: 200, newStatus: canonical },
            );
            setStatusFor(null);
        } catch {
            toast.error(t('admin.officer.statusError'));
        } finally {
            setBusy(null);
        }
    };

    // ------------------------------------------------------------------
    // Wnioski o samoorganizację (zatwierdzenie / sprzeciw, WF-40, S4)
    // ------------------------------------------------------------------
    const decideInitiative = async ({ report, life }, accept) => {
        setBusy(report.id);
        try {
            if (accept) {
                await communityService.startConsultation(report.id).catch(() => {});
                saveLifecycle(report.id, { ...life, stage: STAGES.VOTING_ACTIVE, votes: { tak: 0, nie: 0 } });
                toast.success(t('admin.officer.initiativeApproved', { id: report.id }));
                // публичные страницы (/zgloszenie, /inicjatywy) получат свежие данные при следующем визите
                invalidate();
            } else {
                if (!sprzeciwReason.trim()) {
                    toast.error(t('admin.officer.objectionReasonRequired'));
                    setBusy(null);
                    return;
                }
                saveLifecycle(report.id, {
                    ...life,
                    stage: STAGES.REJECTED,
                    rejectedReason: `Sprzeciw ${selected?.name ?? ''}: ${sprzeciwReason.trim()}`,
                });
                toast.success(t('admin.officer.objectionSaved'));
                invalidate();
            }
            setSprzeciwFor(null);
            setSprzeciwReason('');
        } finally {
            setBusy(null);
        }
    };

    // ------------------------------------------------------------------
    // Render
    // ------------------------------------------------------------------
    const channelName = (c) => t(`admin.integration.channelNames.${c}`);

    return (
        <Stack spacing={2}>
            {/* Wybór instytucji */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.officer.title')}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                    {t('admin.officer.subtitle')}
                </Typography>
                {loading ? (
                    <Skeleton height={52} sx={{ maxWidth: 520 }} />
                ) : (
                    <Stack spacing={1.5}>
                        <FormControl size="small" fullWidth sx={{ maxWidth: 560 }}>
                            <InputLabel>{t('admin.officer.pickInstitution')}</InputLabel>
                            <Select
                                value={institution}
                                label={t('admin.officer.pickInstitution')}
                                onChange={(e) => setInstitution(e.target.value)}
                            >
                                {institutions.map((inst) => (
                                    <MenuItem key={inst.code} value={inst.code}>
                                        {inst.code} — {inst.name} ({channelName(inst.channel)})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {/* Karta instytucji: kanał + klucz demo */}
                        {selected && (
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} flexWrap="wrap" useFlexGap>
                                <Chip size="small"
                                    label={t('admin.integration.channelNames.' + selected.channel)}
                                    sx={{ fontWeight: 800, bgcolor: (CHANNEL_META[selected.channel] || CHANNEL_META.EMAIL).bg, color: (CHANNEL_META[selected.channel] || CHANNEL_META.EMAIL).color }} />
                                <Chip size="small" icon={<KeyOutlinedIcon sx={{ fontSize: 14 }} />}
                                    label={`X-Api-Key: ${selected.apiKey}`}
                                    sx={{ fontWeight: 700, fontFamily: 'monospace', bgcolor: 'var(--bg-secondary)' }} />
                                {selected.email && (
                                    <Chip size="small" icon={<EmailOutlinedIcon sx={{ fontSize: 14 }} />} label={selected.email}
                                        sx={{ fontWeight: 600, bgcolor: 'var(--bg-secondary)' }} />
                                )}
                            </Stack>
                        )}
                    </Stack>
                )}
            </Paper>

            {!institution ? (
                <Alert severity="info">{t('admin.officer.pickFirst')}</Alert>
            ) : (
                <>
                    {/* ===================== STREFA 1: stanowisko urzędnika ===================== */}
                    <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
                            <Typography variant="subtitle1" fontWeight={800}>
                                {t('admin.officer.workspaceTitle', { code: selected?.code ?? '' })} ({channelName(selected?.channel)})
                            </Typography>
                            {selected?.channel === 'REST_PULL' && (
                                <Button size="small" variant="contained" startIcon={<DownloadOutlinedIcon />}
                                    onClick={() => refreshZone(selected.code)}
                                    sx={{ fontWeight: 800, textTransform: 'none' }}>
                                    {t('admin.officer.pullButton')}
                                </Button>
                            )}
                            {selected?.channel === 'REST_PUSH' && (
                                <Button size="small" variant="outlined" startIcon={<ReplayOutlinedIcon />}
                                    onClick={() => refreshZone(selected.code)}
                                    sx={{ fontWeight: 700, textTransform: 'none' }}>
                                    {t('common.refresh')}
                                </Button>
                            )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                            {t(`admin.officer.channelHint.${selected?.channel}`)}
                        </Typography>

                        {/* Kolejka: kanał PULL */}
                        {selected?.channel === 'REST_PULL' && (
                            pullQueue == null ? (
                                <Alert severity="info">{t('admin.officer.pullHint')}</Alert>
                            ) : pullQueue.length === 0 ? (
                                <Alert severity="info">{t('admin.officer.queueEmpty')}</Alert>
                            ) : (
                                <Stack spacing={1}>
                                    {pullQueue.map((r) => (
                                        <Box key={r.id} sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}>
                                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Typography variant="body2" fontWeight={800} noWrap>
                                                        #{r.id} · {r.title}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 480 }}>
                                                        {r.address?.displayName ?? r.address}
                                                    </Typography>
                                                </Box>
                                                <Chip size="small" label={STATUS_LABELS[r.status] ?? r.status}
                                                    sx={{ fontWeight: 800, bgcolor: 'rgba(20, 184, 166, 0.12)', color: '#0D9488' }} />
                                                <Button size="small" variant="contained" startIcon={<SendOutlinedIcon />}
                                                    onClick={() => setStatusFor({ kind: 'PULL', report: r, externalStatus: firstForwardExternal(selected.statusDictionary, r.status), comment: '' })}
                                                    sx={{ fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap' }}>
                                                    {t('admin.officer.sendExternalStatus')}
                                                </Button>
                                            </Stack>
                                        </Box>
                                    ))}
                                </Stack>
                            )
                        )}

                        {/* Skrzynka zewnętrzna: kanał PUSH */}
                        {selected?.channel === 'REST_PUSH' && (
                            externalInbox == null ? (
                                <Skeleton height={80} />
                            ) : externalInbox.length === 0 ? (
                                <Alert severity="info">{t('admin.officer.inboxEmpty')}</Alert>
                            ) : (
                                <Stack spacing={1}>
                                    {externalInbox.map((c) => (
                                        <Box key={c.id} sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}>
                                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Typography variant="body2" fontWeight={800} noWrap>
                                                        #{c.complaintId} · {c.title}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 420 }}>
                                                        {c.address} · {t('admin.officer.idempotency')}: <Box component="span" sx={{ fontFamily: 'monospace' }}>{c.idempotencyKey}</Box>
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace', color: '#64748B' }}>
                                                        ext.status: {c.externalStatus} → {c.canonicalStatus}
                                                    </Typography>
                                                </Box>
                                                <Button size="small" variant="contained" startIcon={<SendOutlinedIcon />}
                                                    onClick={() => setStatusFor({ kind: 'PUSH', extCase: c, externalStatus: firstForwardExternal(selected.statusDictionary, c.canonicalStatus), comment: '' })}
                                                    sx={{ fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap' }}>
                                                    {t('admin.officer.sendWebhook')}
                                                </Button>
                                            </Stack>
                                        </Box>
                                    ))}
                                </Stack>
                            )
                        )}

                        {/* Kolejka: kanał EMAIL */}
                        {selected?.channel === 'EMAIL' && (
                            emailQueue.length === 0 ? (
                                <Alert severity="info">{t('admin.officer.queueEmpty')}</Alert>
                            ) : (
                                <Stack spacing={1}>
                                    {emailQueue.map((r) => (
                                        <Box key={r.id} sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}>
                                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                                                <Box sx={{ width: { xs: '100%', sm: 110 }, flexShrink: 0, borderRadius: '10px', overflow: 'hidden' }}>
                                                    <ReportPhoto report={r} height={64} zoom={false} />
                                                </Box>
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Typography variant="body2" fontWeight={800} noWrap>
                                                        #{r.id} · {r.title}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 420 }}>
                                                        {r.description}
                                                    </Typography>
                                                </Box>
                                                <Chip size="small" label={STATUS_LABELS[r.status]}
                                                    sx={{ fontWeight: 800, bgcolor: 'rgba(124, 58, 237, 0.12)', color: '#6D28D9' }} />
                                                <Button size="small" variant="contained" startIcon={<EmailOutlinedIcon />}
                                                    onClick={() => setStatusFor({ kind: 'EMAIL', report: r, canonical: (STATUS_RANK[r.status] ?? 0) >= 2 ? 'RESOLVED' : 'IN_PROGRESS', comment: '' })}
                                                    sx={{ fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap' }}>
                                                    {t('admin.officer.processEmailReply')}
                                                </Button>
                                            </Stack>
                                        </Box>
                                    ))}
                                </Stack>
                            )
                        )}
                    </Paper>

                    {/* Wnioski mieszkańców o samoorganizację */}
                    <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                        <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                            {t('admin.officer.initiativeRequestsTitle', { count: initiativeRequests.length })}
                        </Typography>
                        {initiativeRequests.length === 0 ? (
                            <Alert severity="info">{t('admin.officer.initiativeRequestsEmpty')}</Alert>
                        ) : (
                            <Stack spacing={1}>
                                {initiativeRequests.map(({ report, life }) => (
                                    <Stack key={report.id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'var(--bg-secondary)', flexWrap: 'wrap', useFlexGap: true }}>
                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography variant="body2" fontWeight={800}>
                                                #{report.id} · {life.proposal?.title ?? report.title}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {life.stage === STAGES.PENDING_ADMIN_APPROVAL
                                                    ? t('admin.officer.awaitingApproval')
                                                    : t('admin.officer.votingActive')}
                                                {life.proposal?.participants ? ` · ${life.proposal.participants} ${t('admin.officer.participantsSuffix')}` : ''}
                                            </Typography>
                                        </Box>
                                        {life.stage === STAGES.PENDING_ADMIN_APPROVAL ? (
                                            <>
                                                <Button size="small" variant="contained" color="success"
                                                    disabled={busy === report.id}
                                                    onClick={() => decideInitiative({ report, life }, true)}
                                                    startIcon={busy === report.id ? <CircularProgress size={14} color="inherit" /> : <CheckCircleOutlineIcon />}
                                                    sx={{ fontWeight: 800, textTransform: 'none' }}>
                                                    {busy === report.id ? t('admin.officer.saving') : t('admin.officer.approveInitiative')}
                                                </Button>
                                                <Button size="small" variant="outlined" color="warning" startIcon={<GavelOutlinedIcon />}
                                                    disabled={busy === report.id}
                                                    onClick={() => setSprzeciwFor({ report, life })}
                                                    sx={{ fontWeight: 700, textTransform: 'none' }}>
                                                    {t('admin.officer.objectInitiative')}
                                                </Button>
                                            </>
                                        ) : (
                                            // Решение принято: кнопки исчезают — остаётся только состояние
                                            <Chip size="small" icon={<HowToVoteOutlinedIcon sx={{ fontSize: 15 }} />}
                                                label={t('admin.officer.votingOpenChip')}
                                                sx={{ fontWeight: 800, bgcolor: 'rgba(20, 184, 166, 0.14)', color: '#0D9488', flexShrink: 0 }} />
                                        )}
                                    </Stack>
                                ))}
                            </Stack>
                        )}
                    </Paper>

                    {/* ===================== STREFA 2: Live Integration Inspector ===================== */}
                    <IntegrationInspector exchange={exchange} />
                </>
            )}

            {/* Modal: status zewnętrzny (PULL / PUSH) lub przetworzenie e-maila */}
            <Dialog open={Boolean(statusFor)} onClose={() => setStatusFor(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>
                    {statusFor?.kind === 'EMAIL'
                        ? t('admin.officer.emailReplyDialogTitle')
                        : t('admin.officer.externalStatusDialogTitle', { code: selected?.code })}
                </DialogTitle>
                <DialogContent>
                    {statusFor && (
                        <Stack spacing={1.5} sx={{ mt: 0.5 }}>
                            <Typography variant="body2" color="text.secondary">
                                {statusFor.kind === 'PUSH'
                                    ? `#${statusFor.extCase.complaintId} — ${statusFor.extCase.title}`
                                    : `#${statusFor.report.id} — ${statusFor.report.title}`}
                            </Typography>
                            {statusFor.kind === 'EMAIL' ? (
                                <FormControl size="small" fullWidth>
                                    <InputLabel>{t('admin.officer.newCanonicalStatus')}</InputLabel>
                                    <Select
                                        value={statusFor.canonical}
                                        label={t('admin.officer.newCanonicalStatus')}
                                        onChange={(e) => setStatusFor({ ...statusFor, canonical: e.target.value })}
                                    >
                                        {['ROUTED', 'IN_PROGRESS', 'RESOLVED'].map((s) => {
                                            const backward = (STATUS_RANK[s] ?? -1) < (STATUS_RANK[statusFor.report?.status] ?? -1);
                                            return (
                                                <MenuItem key={s} value={s} disabled={backward}>
                                                    {STATUS_LABELS[s]}{backward ? ` (${t('admin.officer.backwardHint')})` : ''}
                                                </MenuItem>
                                            );
                                        })}
                                    </Select>
                                </FormControl>
                            ) : (
                                <>
                                    <FormControl size="small" fullWidth>
                                        <InputLabel>{t('admin.officer.externalStatusLabel')}</InputLabel>
                                        <Select
                                            value={statusFor.externalStatus}
                                            label={t('admin.officer.externalStatusLabel')}
                                            onChange={(e) => setStatusFor({ ...statusFor, externalStatus: e.target.value })}
                                        >
                                            {Object.entries(selected?.statusDictionary ?? {}).map(([ext, mapped]) => {
                                                // Cofnięcia w tył są blokowane w UI — system odrzuciłby je z WF-85
                                                const currentCanonical = statusFor.kind === 'PUSH'
                                                    ? (statusFor.extCase?.canonicalStatus ?? 'ROUTED')
                                                    : (statusFor.report?.status ?? 'ROUTED');
                                                const backward = (STATUS_RANK[mapped] ?? -1) < (STATUS_RANK[currentCanonical] ?? -1);
                                                return (
                                                    <MenuItem key={ext} value={ext} disabled={backward}>
                                                        {ext} → {STATUS_LABELS[mapped] ?? mapped}
                                                        {backward ? ` (${t('admin.officer.backwardHint')})` : ''}
                                                    </MenuItem>
                                                );
                                            })}
                                            {/* Slownikowe odrzucenie: kod poza słownikiem urzędu */}
                                            {statusFor.kind === 'PUSH' && (
                                                <MenuItem value="BŁĄD_WEWNĘTRZNY_XYZ">
                                                    BŁĄD_WEWNĘTRZNY_XYZ → {t('admin.officer.unknownStatusHint')}
                                                </MenuItem>
                                            )}
                                            {statusFor.kind === 'PULL' && (
                                                <MenuItem value="OTWORZONE_PONOWNIE">
                                                    OTWORZONE_PONOWNIE → {t('admin.officer.unknownStatusHint')}
                                                </MenuItem>
                                            )}
                                        </Select>
                                    </FormControl>
                                    <Typography variant="caption" color="text.secondary">
                                        {t('admin.officer.mappingHint')}
                                    </Typography>
                                </>
                            )}
                            <TextField
                                fullWidth multiline minRows={3}
                                label={t('admin.officer.officialResponse')}
                                placeholder={t('admin.officer.officialResponsePlaceholder')}
                                value={statusFor.comment}
                                onChange={(e) => setStatusFor({ ...statusFor, comment: e.target.value.slice(0, 300) })}
                            />
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setStatusFor(null)} sx={{ textTransform: 'none' }}>{t('common.cancel')}</Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            if (statusFor?.kind === 'PULL') sendPullStatus();
                            else if (statusFor?.kind === 'PUSH') sendPushWebhook();
                            else changeEmailStatus();
                        }}
                        disabled={busy != null}
                        sx={{ fontWeight: 800, textTransform: 'none' }}
                    >
                        {statusFor?.kind === 'PUSH' ? t('admin.officer.sendWebhook') : t('admin.officer.sendStatus')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Modal sprzeciwu instytucji */}
            <Dialog open={Boolean(sprzeciwFor)} onClose={() => setSprzeciwFor(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>{t('admin.officer.objectionTitle')}</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {t('admin.officer.objectionHint')}
                    </Typography>
                    <TextField
                        fullWidth multiline minRows={3}
                        label={t('admin.officer.objectionReasonLabel')}
                        value={sprzeciwReason}
                        onChange={(e) => setSprzeciwReason(e.target.value.slice(0, 300))}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSprzeciwFor(null)} sx={{ textTransform: 'none' }}>{t('common.cancel')}</Button>
                    <Button variant="contained" color="warning"
                        onClick={() => sprzeciwFor && decideInitiative(sprzeciwFor, false)}
                        disabled={busy === sprzeciwFor?.report?.id} sx={{ fontWeight: 800, textTransform: 'none' }}>
                        {t('admin.officer.saveObjection')}
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
};

export default AdminOfficerTab;
