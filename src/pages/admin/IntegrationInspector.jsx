// IntegrationInspector.jsx — STREFA 2: Konsola Zewnętrznego API, Rejestr dostarczeń
// (outbox) i symulacje awarii (Live Integration Inspector, scenariusz S7).
//  - przełączniki Chaos Engineering per instytucja: Online (200) / Opóźnienie (>5 s
//    timeout) / Awaria serwera (503),
//  - rejestr dostarczeń z liczbą prób, kluczem idempotencji i „Ponów wysyłkę" (WF-89),
//  - dziennik webhooków instytucji: mapowanie słowników zewnętrznych (WF-85) i odrzucenia,
//  - żywy inspektor JSON: ostatni Canonical Payload + odpowiedź webhooka.
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Box, Stack, Typography, Paper, Chip, Button, IconButton, Tooltip,
    Table, TableHead, TableBody, TableRow, TableCell, Dialog, DialogTitle,
    DialogContent, Alert, ToggleButtonGroup, ToggleButton, Skeleton,
} from '@mui/material';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import NetworkCheckOutlinedIcon from '@mui/icons-material/NetworkCheckOutlined';
import { useLanguage } from '../../i18n/LanguageContext';
import { integrationApi } from '../../services/integrationApi';
import toast from 'react-hot-toast';

const MODE_META = {
    ONLINE: { color: '#059669', bg: 'rgba(5, 150, 105, 0.12)', labelKey: 'admin.integration.modes.ONLINE' },
    DELAY: { color: '#B45309', bg: 'rgba(180, 83, 9, 0.12)', labelKey: 'admin.integration.modes.DELAY' },
    DOWN: { color: '#DC2626', bg: 'rgba(220, 38, 38, 0.12)', labelKey: 'admin.integration.modes.DOWN' },
};

const STATUS_META = {
    DELIVERED: { color: '#047857', bg: 'rgba(5, 150, 105, 0.1)' },
    FAILED: { color: '#B91C1C', bg: 'rgba(220, 38, 38, 0.1)' },
    FALLBACK_EMAIL: { color: '#B45309', bg: 'rgba(217, 119, 6, 0.12)' },
    PENDING: { color: '#475569', bg: 'rgba(71, 85, 105, 0.12)' },
};

const CHANNEL_META = {
    REST_PUSH: { color: '#4338CA', bg: 'rgba(67, 56, 202, 0.1)' },
    REST_PULL: { color: '#0E7490', bg: 'rgba(14, 116, 144, 0.1)' },
    EMAIL: { color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.1)' },
};

const ChannelChip = ({ channel }) => {
    const meta = CHANNEL_META[channel] || CHANNEL_META.EMAIL;
    return <Chip size="small" label={channel} sx={{ fontWeight: 800, fontSize: '0.6rem', bgcolor: meta.bg, color: meta.color }} />;
};

const StatusChip = ({ status }) => {
    const meta = STATUS_META[status] || STATUS_META.PENDING;
    return <Chip size="small" label={status} sx={{ fontWeight: 800, fontSize: '0.6rem', bgcolor: meta.bg, color: meta.color }} />;
};

// Faza 5: etykiety i kolory wyniku „Testuj połączenie"
const testResultMeta = (result) => {
    if (result.ok) return { color: '#047857', bg: 'rgba(5, 150, 105, 0.1)' };
    if (result.authValid === false) return { color: '#B91C1C', bg: 'rgba(220, 38, 38, 0.1)' };
    return { color: '#B45309', bg: 'rgba(180, 83, 9, 0.12)' };
};
const testResultLabel = (result) => {
    if (result.ok) return `OK · ${result.latencyMs} ms`;
    if (result.authValid === false) return '401/403';
    if (result.reachable) return `HTTP ${result.httpStatus ?? '—'}`;
    return 'NO RESP';
};

const JsonDialog = ({ data, onClose }) => (
    <Dialog open={Boolean(data)} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>{data?.title}</DialogTitle>
        <DialogContent>
            {Object.entries(data?.sections ?? {}).map(([name, content]) => (
                <Box key={name} sx={{ mb: 2 }}>
                    <Typography variant="caption" fontWeight={800} sx={{ display: 'block', mb: 0.5, color: 'text.secondary' }}>
                        {name}
                    </Typography>
                    <Box
                        component="pre"
                        sx={{
                            m: 0, p: 1.5, borderRadius: '10px', bgcolor: '#0F172A', color: '#E2E8F0',
                            fontSize: '0.72rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                        }}
                    >
                        {typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
                    </Box>
                </Box>
            ))}
        </DialogContent>
    </Dialog>
);

const IntegrationInspector = ({ exchange }) => {
    const { t } = useLanguage();
    const [simulator, setSimulator] = useState([]);
    const [outbox, setOutbox] = useState([]);
    const [inboundLog, setInboundLog] = useState([]);
    const [deliveries, setDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [retryBusy, setRetryBusy] = useState(null);
    const [jsonView, setJsonView] = useState(null);
    const [modeBusy, setModeBusy] = useState(null);
    // Faza 5: „Testuj połączenie" — wynik per instytucja (ok/auth/latencja/status)
    const [testBusy, setTestBusy] = useState(null);
    const [testResults, setTestResults] = useState({});

    const refresh = useCallback(async (silent = true) => {
        if (!silent) setLoading(true);
        try {
            const [sim, out, log, del] = await Promise.all([
                integrationApi.getSimulator().catch(() => []),
                integrationApi.getOutbox().catch(() => []),
                integrationApi.getInboundLog().catch(() => []),
                integrationApi.getDeliveries().catch(() => []),
            ]);
            setSimulator(Array.isArray(sim) ? sim : []);
            setOutbox(Array.isArray(out) ? out : []);
            setInboundLog(Array.isArray(log) ? log : []);
            setDeliveries(Array.isArray(del) ? del : []);
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh(false);
        // „Żywy" inspektor: odświeżanie co 5 s, gdy zakładka jest widoczna
        const timer = setInterval(() => {
            if (document.visibilityState === 'visible') refresh(true);
        }, 5000);
        return () => clearInterval(timer);
    }, [refresh]);

    const setMode = async (code, mode) => {
        setModeBusy(code);
        try {
            await integrationApi.setMode(code, mode);
            toast.success(`${code}: ${t(`admin.integration.modes.${mode}`)}`);
            await refresh(true);
        } catch {
            toast.error(t('admin.integration.modeError'));
        } finally {
            setModeBusy(null);
        }
    };

    const retry = async (row) => {
        setRetryBusy(row.id);
        try {
            const result = await integrationApi.retryOutbox(row.id);
            toast.success(result.message || t('admin.integration.retryOk'));
            await refresh(true);
        } catch (err) {
            const detail = err?.response?.data?.message;
            toast.error(detail || t('admin.integration.retryError'));
        } finally {
            setRetryBusy(null);
        }
    };

    // Faza 5: POST /api/admin/institutions/{id}/test-connection — dostępność
    // + autoryzacja systemu instytucji (SSRF-guard; OAuth client_credentials pełny przepływ)
    const testConnection = async (inst) => {
        if (!inst.departmentId) {
            toast.error(t('admin.integration.testNoDepartment'));
            return;
        }
        setTestBusy(inst.code);
        try {
            const result = await integrationApi.testConnection(inst.departmentId);
            setTestResults((prev) => ({ ...prev, [inst.code]: result }));
            if (result.ok) {
                toast.success(t('admin.integration.testOk', { code: inst.code }));
            } else {
                toast.error(t('admin.integration.testFail', { code: inst.code }));
            }
        } catch (err) {
            const detail = err?.response?.data?.message;
            toast.error(detail || t('admin.integration.testError'));
        } finally {
            setTestBusy(null);
        }
    };

    const showPayload = (row) => setJsonView({
        title: `${t('admin.integration.payloadTitle')} #${row.id} — ${row.channel}`,
        sections: {
            'Idempotency-Key': row.idempotencyKey,
            'Canonical Payload': row.payload,
            'X-Api-Key / headers': {
                'X-Api-Key': '(klucz wychodzący portalu: dev-outbound-key-456)',
                'Idempotency-Key': row.idempotencyKey,
                'Content-Type': 'application/json',
            },
            ...(row.lastError ? { 'lastError': row.lastError } : {}),
        },
    });

    const showInbound = (row) => setJsonView({
        title: `${t('admin.integration.inboundPayloadTitle')} — ${row.institutionCode}`,
        sections: {
            'externalStatus → mappedStatus': `${row.externalStatus ?? '—'} → ${row.mappedStatus ?? '—'}`,
            'reason': row.reason,
            'payload (format własny urzędu)': row.payload,
        },
    });

    const rejected = useMemo(() => inboundLog.filter((r) => !r.accepted), [inboundLog]);

    return (
        <Stack spacing={2}>
            {/* Nagłówek strefy 2 */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
                    <Box>
                        <Typography variant="subtitle1" fontWeight={800}>
                            {t('admin.integration.title')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {t('admin.integration.subtitle')}
                        </Typography>
                    </Box>
                    <Button
                        size="small" variant="outlined" startIcon={<RefreshOutlinedIcon />}
                        onClick={() => refresh(false)} sx={{ fontWeight: 700, textTransform: 'none' }}
                    >
                        {t('common.refresh')}
                    </Button>
                </Stack>
            </Paper>

            {/* Konsola Chaos Engineering */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.integration.chaosTitle')}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                    {t('admin.integration.chaosSubtitle')}
                </Typography>
                {loading ? (
                    <Skeleton height={44} />
                ) : (
                    <Stack spacing={1}>
                        {simulator.map((inst) => {
                            const meta = MODE_META[inst.mode] || MODE_META.ONLINE;
                            return (
                                <Stack
                                    key={inst.code}
                                    direction={{ xs: 'column', md: 'row' }}
                                    spacing={1}
                                    alignItems={{ xs: 'flex-start', md: 'center' }}
                                    sx={{ p: 1.25, borderRadius: '12px', bgcolor: 'var(--bg-secondary)' }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
                                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: meta.color, flexShrink: 0 }} />
                                        <Typography variant="body2" fontWeight={800} noWrap>
                                            {inst.code}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
                                            {inst.name}
                                        </Typography>
                                        <Chip size="small" label={t(`admin.integration.channelNames.${inst.channel}`)}
                                            sx={{ fontWeight: 800, fontSize: '0.58rem', bgcolor: 'rgba(20, 184, 166, 0.12)', color: '#0D9488' }} />
                                    </Box>
                                    <ToggleButtonGroup
                                        size="small"
                                        exclusive
                                        value={inst.mode}
                                        onChange={(_, v) => v && setMode(inst.code, v)}
                                        disabled={modeBusy === inst.code}
                                        sx={{ flexShrink: 0 }}
                                    >
                                        {['ONLINE', 'DELAY', 'DOWN'].map((m) => (
                                            <ToggleButton key={m} value={m}
                                                sx={{
                                                    textTransform: 'none', fontWeight: 700, fontSize: '0.7rem',
                                                    px: 1.25, py: 0.4,
                                                    ...(inst.mode === m ? {
                                                        bgcolor: MODE_META[m].bg + ' !important',
                                                        color: MODE_META[m].color + ' !important',
                                                    } : {}),
                                                }}
                                            >
                                                {t(`admin.integration.modeButtons.${m}`)}
                                            </ToggleButton>
                                        ))}
                                    </ToggleButtonGroup>
                                    {/* Faza 5: test połączenia — dostępność + autoryzacja */}
                                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<NetworkCheckOutlinedIcon />}
                                            disabled={testBusy === inst.code}
                                            onClick={() => testConnection(inst)}
                                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.7rem', px: 1.25, py: 0.4 }}
                                            aria-label={`${t('admin.integration.testConnection')} ${inst.code}`}
                                        >
                                            {testBusy === inst.code
                                                ? t('admin.integration.testing')
                                                : t('admin.integration.testConnection')}
                                        </Button>
                                        {testResults[inst.code] && (
                                            <Tooltip title={`${testResults[inst.code].message} (${testResults[inst.code].target ?? '—'})`}>
                                                <Chip
                                                    size="small"
                                                    aria-live="polite"
                                                    label={testResultLabel(testResults[inst.code])}
                                                    sx={{
                                                        fontWeight: 800, fontSize: '0.58rem',
                                                        bgcolor: testResultMeta(testResults[inst.code]).bg,
                                                        color: testResultMeta(testResults[inst.code]).color,
                                                    }}
                                                />
                                            </Tooltip>
                                        )}
                                    </Stack>
                                </Stack>
                            );
                        })}
                    </Stack>
                )}
            </Paper>

            {/* Rejestr dostarczeń (outbox) */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.integration.outboxTitle')} ({outbox.length})
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    {t('admin.integration.outboxSubtitle')}
                </Typography>
                {loading ? (
                    <Skeleton height={120} />
                ) : outbox.length === 0 ? (
                    <Alert severity="info">{t('admin.integration.outboxEmpty')}</Alert>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>{t('admin.integration.tbl.complaint')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.institution')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.channel')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.status')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.attempts')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.idempotency')}</TableCell>
                                    <TableCell align="right">{t('admin.integration.tbl.action')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {outbox.slice(0, 20).map((row) => (
                                    <TableRow key={row.id} hover>
                                        <TableCell>#{row.complaintId}</TableCell>
                                        <TableCell>
                                            <Typography variant="caption" fontWeight={700}>{row.institutionCode}</Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                {row.institutionName?.slice(0, 34)}
                                            </Typography>
                                        </TableCell>
                                        <TableCell><ChannelChip channel={row.channel} /></TableCell>
                                        <TableCell>
                                            <StatusChip status={row.status} />
                                            {row.lastError && (
                                                <Tooltip title={row.lastError}>
                                                    <Typography variant="caption" color="error" sx={{ display: 'block', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {row.lastError}
                                                    </Typography>
                                                </Tooltip>
                                            )}
                                        </TableCell>
                                        <TableCell>{row.attempts}</TableCell>
                                        <TableCell>
                                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{row.idempotencyKey}</Typography>
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Tooltip title={t('admin.integration.showPayload')}>
                                                <IconButton size="small" onClick={() => showPayload(row)}>
                                                    <CodeOutlinedIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title={t('admin.integration.retry')}>
                                                <IconButton size="small" onClick={() => retry(row)} disabled={retryBusy === row.id}>
                                                    <ReplayOutlinedIcon fontSize="small" />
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

            {/* Faza 5: kanoniczny rejestr dostarczeń (delivery + delivery_attempt) */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.integration.deliveriesTitle')} ({deliveries.length})
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    {t('admin.integration.deliveriesSubtitle')}
                </Typography>
                {loading ? (
                    <Skeleton height={90} />
                ) : deliveries.length === 0 ? (
                    <Alert severity="info">{t('admin.integration.deliveriesEmpty')}</Alert>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>{t('admin.integration.tbl.complaint')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.institution')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.adapter')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.status')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.attempts')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.lastAttempt')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.externalRef')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {deliveries.slice(0, 15).map((row) => {
                                    const log = Array.isArray(row.attemptsLog) ? row.attemptsLog : [];
                                    const lastAttempt = log.length > 0 ? log[log.length - 1] : null;
                                    return (
                                        <TableRow key={row.id} hover>
                                            <TableCell>#{row.complaintId}</TableCell>
                                            <TableCell>
                                                <Typography variant="caption" fontWeight={700}>{row.institutionCode}</Typography>
                                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                    {row.institutionName?.slice(0, 30)}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Chip size="small" label={`${row.channel}${row.adapter ? ` · ${row.adapter}` : ''}`}
                                                    sx={{ fontWeight: 800, fontSize: '0.55rem', bgcolor: 'rgba(67, 56, 202, 0.1)', color: '#4338CA' }} />
                                            </TableCell>
                                            <TableCell><StatusChip status={row.status} /></TableCell>
                                            <TableCell>{row.attempts}</TableCell>
                                            <TableCell>
                                                {lastAttempt ? (
                                                    <Tooltip title={lastAttempt.detail}>
                                                        <Typography variant="caption" sx={{ fontFamily: 'monospace', display: 'block', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {lastAttempt.outcome}
                                                            {lastAttempt.statusCode ? ` (${lastAttempt.statusCode})` : ''}
                                                        </Typography>
                                                    </Tooltip>
                                                ) : '—'}
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                                    {row.externalRef ?? '—'}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </Box>
                )}
            </Paper>

            {/* Dziennik webhooków */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.integration.inboundTitle')} ({inboundLog.length}
                    {rejected.length > 0 && ` · ${t('admin.integration.rejectedCount', { count: rejected.length })}`})
                </Typography>
                {loading ? (
                    <Skeleton height={90} />
                ) : inboundLog.length === 0 ? (
                    <Alert severity="info">{t('admin.integration.inboundEmpty')}</Alert>
                ) : (
                    <Box sx={{ overflowX: 'auto' }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>{t('admin.integration.tbl.time')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.institution')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.externalStatus')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.mapped')}</TableCell>
                                    <TableCell>{t('admin.integration.tbl.verdict')}</TableCell>
                                    <TableCell align="right">{t('admin.integration.tbl.payload')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {inboundLog.slice(0, 15).map((row) => (
                                    <TableRow key={row.id} hover>
                                        <TableCell>
                                            <Typography variant="caption">
                                                {row.receivedAt ? new Date(row.receivedAt).toLocaleTimeString() : '—'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell><Typography variant="caption" fontWeight={800}>{row.institutionCode}</Typography></TableCell>
                                        <TableCell>
                                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{row.externalStatus}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: row.accepted ? 800 : 400 }}>
                                                {row.mappedStatus ?? '—'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip size="small" label={row.accepted ? 'OK' : row.reason}
                                                sx={{
                                                    fontWeight: 800, fontSize: '0.58rem',
                                                    bgcolor: row.accepted ? 'rgba(5,150,105,0.12)' : 'rgba(220,38,38,0.12)',
                                                    color: row.accepted ? '#047857' : '#B91C1C',
                                                }} />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Tooltip title={t('admin.integration.showPayload')}>
                                                <IconButton size="small" onClick={() => showInbound(row)}>
                                                    <BugReportOutlinedIcon fontSize="small" />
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

            {/* Żywy inspektor JSON */}
            <Paper sx={{ p: 2, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    {t('admin.integration.inspectorTitle')}
                </Typography>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="caption" fontWeight={800} sx={{ display: 'block', mb: 0.5 }}>
                            {t('admin.integration.lastRequest')}
                        </Typography>
                        <Box component="pre" sx={{
                            m: 0, p: 1.5, borderRadius: '10px', bgcolor: '#0F172A', color: '#E2E8F0',
                            fontSize: '0.68rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            overflowX: 'auto', maxHeight: 230, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                        }}>
                            {exchange?.request
                                ? JSON.stringify(exchange.request, null, 2)
                                : t('admin.integration.noRequestYet')}
                        </Box>
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="caption" fontWeight={800} sx={{ display: 'block', mb: 0.5 }}>
                            {t('admin.integration.lastResponse')}
                        </Typography>
                        <Box component="pre" sx={{
                            m: 0, p: 1.5, borderRadius: '10px', bgcolor: '#0F172A', color: '#A7F3D0',
                            fontSize: '0.68rem', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            overflowX: 'auto', maxHeight: 230, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                        }}>
                            {exchange?.response
                                ? JSON.stringify(exchange.response, null, 2)
                                : t('admin.integration.noResponseYet')}
                        </Box>
                    </Box>
                </Stack>
            </Paper>

            <JsonDialog data={jsonView} onClose={() => setJsonView(null)} />
        </Stack>
    );
};

export default IntegrationInspector;
