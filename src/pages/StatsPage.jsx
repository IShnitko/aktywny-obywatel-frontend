// StatsPage.jsx — otwarty dashboard „Statystyki i Wyniki” (/statystyki).
// Bogata infografika: hero z fotografią Wrocławia i pierścieniami KPI,
// area-chart dynamiki rozwiązań, gradientowe bary dzielnic z mini-zdjęciami,
// donut kategorii i galeria sukcesów mieszkańców „Było / Stało się” z realnych
// danych /api/stats/** oraz /api/complaints.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Container, Typography, Paper, Stack, Chip, Skeleton, Alert, Button,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';

import { statsService } from '../services/statsService';
import { complaintService } from '../services/complaintService';
import { useLanguage } from '../i18n/LanguageContext';
import { getCategoryIcon } from '../config/categoryIcons';
import { loadLifecycle, STAGES } from '../utils/initiativeLifecycle';
import { districtRealPhoto } from '../config/realPhotos';
import { categoryFallbackPhoto } from '../config/categoryFallbackPhotos';
import ReportPhoto, { AttributionBadge } from '../components/Common/ReportPhoto';
import heroPhoto from '../assets/luk_wro-centennial-hall.jpg';

// ---------------------------------------------------------------------------
// KPI — pierścień (radial progress) w stylu hero
// ---------------------------------------------------------------------------
const DonutRing = ({ value, valueText, label, sublabel, color = '#2DD4BF', size = 118 }) => {
    const stroke = 10;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    return (
        <Stack alignItems="center" spacing={1}>
            <Box sx={{ position: 'relative', width: size, height: size }}>
                <Box component="svg" width={size} height={size} sx={{ transform: 'rotate(-90deg)' }}>
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={stroke} />
                    <circle
                        cx={size / 2} cy={size / 2} r={r} fill="none"
                        stroke={color} strokeWidth={stroke} strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={c * (1 - pct / 100)}
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                </Box>
                <Box sx={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <Typography sx={{ fontWeight: 900, fontSize: size * 0.21, color: '#fff', lineHeight: 1 }}>
                        {valueText ?? `${Math.round(pct)}%`}
                    </Typography>
                </Box>
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 800, textAlign: 'center', maxWidth: 150 }}>
                {label}
            </Typography>
            {sublabel && (
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', mt: -0.75 }}>
                    {sublabel}
                </Typography>
            )}
        </Stack>
    );
};

// ---------------------------------------------------------------------------
// Area chart — dynamika zgłoszeń i rozwiązań po miesiącach (SVG)
// ---------------------------------------------------------------------------
const MonthlyAreaChart = ({ series, labels }) => {
    const W = 720;
    const H = 240;
    const PAD = { l: 34, r: 12, t: 14, b: 26 };
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    const max = Math.max(1, ...series.flatMap((s) => s.values));

    const pointsOf = (values) => values.map((v, i) => [
        PAD.l + (innerW * i) / Math.max(1, values.length - 1),
        PAD.t + innerH - (innerH * v) / max,
    ]);
    const lineOf = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const areaOf = (pts) => `${lineOf(pts)} L${pts[pts.length - 1][0].toFixed(1)} ${PAD.t + innerH} L${pts[0][0].toFixed(1)} ${PAD.t + innerH} Z`;

    const reportsPts = pointsOf(series[0].values);
    const resolvedPts = pointsOf(series[1].values);

    return (
        <Box component="svg" viewBox={`0 0 ${W} ${H}`} sx={{ width: '100%', height: 'auto', display: 'block' }}>
            <defs>
                <linearGradient id="aoAreaReports" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#0D9488" stopOpacity="0.42" />
                    <stop offset="1" stopColor="#0D9488" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="aoAreaResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#2DD4BF" stopOpacity="0.5" />
                    <stop offset="1" stopColor="#2DD4BF" stopOpacity="0.03" />
                </linearGradient>
            </defs>
            {/* siatka */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                <line key={f} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + innerH * f} y2={PAD.t + innerH * f} stroke="rgba(15,23,42,0.06)" />
            ))}
            <path d={areaOf(reportsPts)} fill="url(#aoAreaReports)" />
            <path d={lineOf(reportsPts)} fill="none" stroke="#0D9488" strokeWidth="2.6" strokeLinecap="round" />
            <path d={areaOf(resolvedPts)} fill="url(#aoAreaResolved)" />
            <path d={lineOf(resolvedPts)} fill="none" stroke="#2DD4BF" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1 0" />
            {reportsPts.map((p, i) => <circle key={`r${i}`} cx={p[0]} cy={p[1]} r="3.2" fill="#0D9488" />)}
            {resolvedPts.map((p, i) => <circle key={`s${i}`} cx={p[0]} cy={p[1]} r="3.2" fill="#2DD4BF" />)}
            {/* etykiety osi X */}
            {labels.map((lb, i) => (
                <text
                    key={lb}
                    x={PAD.l + (innerW * i) / Math.max(1, labels.length - 1)}
                    y={H - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                >
                    {lb}
                </text>
            ))}
        </Box>
    );
};

// ---------------------------------------------------------------------------
// Donut kategorii (SVG)
// ---------------------------------------------------------------------------
const CategoryDonut = ({ data }) => {
    const size = 190;
    const stroke = 26;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const total = data.reduce((acc, d) => acc + d.value, 0) || 1;
    // Czyste wyliczenie łuków przed renderem (bez mutacji w callbacku JSX)
    const arcs = data.reduce((list, d) => {
        const prev = list.length > 0 ? list[list.length - 1].end : 0;
        const frac = d.value / total;
        list.push({
            key: d.key,
            color: d.color,
            dash: `${(c * frac).toFixed(1)} ${(c * (1 - frac)).toFixed(1)}`,
            offset: -c * prev,
            end: prev + frac,
        });
        return list;
    }, []);
    return (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems="center">
            <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
                <Box component="svg" width={size} height={size} sx={{ transform: 'rotate(-90deg)' }}>
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(15,23,42,0.05)" strokeWidth={stroke} />
                    {arcs.map((a) => (
                        <circle
                            key={a.key}
                            cx={size / 2} cy={size / 2} r={r} fill="none"
                            stroke={a.color} strokeWidth={stroke}
                            strokeDasharray={a.dash}
                            strokeDashoffset={a.offset}
                            strokeLinecap="butt"
                        />
                    ))}
                </Box>
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography sx={{ fontWeight: 900, fontSize: '1.5rem', color: 'var(--text-primary)' }}>{total}</Typography>
                    <Typography variant="caption" color="text.secondary">Σ</Typography>
                </Box>
            </Box>
            <Stack spacing={0.75} sx={{ flex: 1, width: '100%' }}>
                {data.slice(0, 6).map((d) => (
                    <Stack key={d.key} direction="row" alignItems="center" spacing={1}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                        <Typography variant="caption" sx={{ flex: 1, color: 'var(--text-primary)', fontWeight: 600 }}>
                            {d.label}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontWeight: 800 }}>
                            {d.value}
                        </Typography>
                    </Stack>
                ))}
            </Stack>
        </Stack>
    );
};

const StatsPage = () => {
    const navigate = useNavigate();
    const { t, tCategory } = useLanguage();
    const [summary, setSummary] = useState(null);
    const [districts, setDistricts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const [sum, dist, cats, list] = await Promise.all([
                    statsService.getSummary(),
                    statsService.getDistricts(),
                    statsService.getCategories(),
                    complaintService.getAll(0, 60),
                ]);
                setSummary(sum);
                setDistricts(dist || []);
                setCategories(cats || []);
                setComplaints(list?.content || []);
            } catch (err) {
                console.error('Błąd ładowania statystyk:', err);
                setError(t('pages.reports.emptyText'));
            } finally {
                setLoading(false);
            }
        };
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ===== Wyliczenia KPI =====
    const total = summary?.total ?? complaints.length;
    const resolvedTotal = summary?.resolved ?? complaints.filter((c) => c.status === 'RESOLVED').length;
    const resolvedRate = total > 0 ? Math.round((resolvedTotal / total) * 100) : 0;

    // Średni czas reakcji (dni): createdAt → updatedAt dla rozwiązanych
    const avgReactionDays = useMemo(() => {
        const resolvedWithDates = complaints.filter((c) => c.status === 'RESOLVED' && c.createdAt && c.updatedAt);
        if (resolvedWithDates.length === 0) return null;
        const sumDays = resolvedWithDates.reduce((acc, c) => {
            const days = (new Date(c.updatedAt) - new Date(c.createdAt)) / 86400000;
            return acc + Math.max(0, days);
        }, 0);
        return Math.max(1, Math.round(sumDays / resolvedWithDates.length));
    }, [complaints]);

    // Wkład mieszkańców (zakończone akcje inicjatyw) vs służb miejskich
    const communityShare = useMemo(() => {
        const completed = summary?.initiativesCompleted ?? 0;
        if (!resolvedTotal) return 0;
        return Math.min(100, Math.round((completed / resolvedTotal) * 100));
    }, [summary, resolvedTotal]);

    // ===== Dynamika miesięczna (ostatnie 6 miesięcy) =====
    const monthly = useMemo(() => {
        const now = new Date();
        const months = [];
        for (let i = 5; i >= 0; i -= 1) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('pl-PL', { month: 'short' }) });
        }
        const created = months.map((m) => complaints.filter((c) => (c.createdAt || '').startsWith(m.key)).length);
        const resolved = months.map((m) => complaints.filter((c) => c.status === 'RESOLVED' && (c.updatedAt || '').startsWith(m.key)).length);
        return { labels: months.map((m) => m.label), series: [
            { name: t('pages.stats.monthlyReports'), values: created },
            { name: t('pages.stats.monthlyResolved'), values: resolved },
        ] };
    }, [complaints, t]);

    // ===== Galeria sukcesów „Było / Stało się” =====
    const successes = useMemo(() => {
        return complaints
            .filter((c) => c.status === 'RESOLVED')
            .slice(0, 3)
            .map((c) => {
                const lifecycle = loadLifecycle(c.id);
                const completed = lifecycle.stage === STAGES.COMPLETED && lifecycle.report;
                return {
                    complaint: c,
                    beforeUrl: c.firstAttachmentId
                        ? `/api/complaints/attachments/${c.firstAttachmentId}/download`
                        : null,
                    afterUrl: completed?.photoUrls?.[0] ?? null,
                    volunteers: lifecycle.participants?.length ?? null,
                    points: completed ? 300 : null,
                    description: completed?.description ?? null,
                };
            });
    }, [complaints]);

    const maxDistrictTotal = Math.max(1, ...districts.map((d) => d.total));

    // ===== Donut kategorii =====
    const donutData = useMemo(() => categories.slice(0, 8).map((c) => {
        const { color } = getCategoryIcon(c.category);
        return { key: c.category, label: tCategory(c.category), value: c.total, color };
    }), [categories, tCategory]);

    return (
        <Box>
            {/* ===== HERO z fotografią Wrocławia + KPI pierścienie ===== */}
            <Box sx={{
                position: 'relative',
                minHeight: 380,
                backgroundImage: `linear-gradient(115deg, rgba(13, 148, 136, 0.88) 0%, rgba(19, 78, 74, 0.82) 45%, rgba(30, 58, 138, 0.9) 100%), url(${heroPhoto})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: '#fff',
            }}>
                <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
                    <Chip
                        icon={<CampaignOutlinedIcon sx={{ color: '#fff !important' }} />}
                        label={t('pages.stats.heroBadge')}
                        sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 800, mb: 2, backdropFilter: 'blur(6px)' }}
                    />
                    <Typography variant="h2" fontWeight={900} sx={{ fontSize: { xs: '1.9rem', md: '2.8rem' }, letterSpacing: '-0.02em' }}>
                        {t('pages.stats.title')}
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 1, color: 'rgba(255,255,255,0.85)', maxWidth: 640, lineHeight: 1.7 }}>
                        {t('pages.stats.subtitle')}
                    </Typography>

                    {/* KPI rings */}
                    <Stack direction="row" sx={{ mt: { xs: 4, md: 5 }, flexWrap: 'wrap', gap: { xs: 3, md: 8 }, justifyContent: { xs: 'flex-start', md: 'flex-start' } }}>
                        <DonutRing
                            value={resolvedRate}
                            label={t('pages.stats.kpiResolved')}
                            color="#2DD4BF"
                            sublabel={`${resolvedTotal} / ${total}`}
                        />
                        <DonutRing
                            value={avgReactionDays ? Math.min(100, Math.max(15, 100 - avgReactionDays * 6)) : 0}
                            valueText={avgReactionDays ? `${avgReactionDays}` : '—'}
                            label={t('pages.stats.kpiReaction')}
                            color="#7DD3FC"
                            sublabel={avgReactionDays ? `${avgReactionDays} ${t('pages.stats.kpiDays')}` : '—'}
                        />
                        <DonutRing
                            value={communityShare}
                            label={t('pages.stats.kpiCommunity')}
                            color="#FBBF24"
                            sublabel={`${100 - communityShare}% ${t('pages.stats.kpiInstitutions').toLowerCase()}`}
                        />
                    </Stack>
                </Container>
            </Box>

            <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
                {error && <Alert severity="warning" sx={{ mb: 3 }}>{error}</Alert>}

                {/* ===== Dynamika miesięczna (area chart) ===== */}
                <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: '18px', border: '1px solid rgba(15,23,42,0.06)', mb: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
                        <Typography variant="h6" fontWeight={800}>{t('pages.stats.monthlyDynamics')}</Typography>
                        <Stack direction="row" spacing={2}>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: '#0D9488' }} />
                                <Typography variant="caption" fontWeight={700}>{t('pages.stats.monthlyReports')}</Typography>
                            </Stack>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: '#2DD4BF' }} />
                                <Typography variant="caption" fontWeight={700}>{t('pages.stats.monthlyResolved')}</Typography>
                            </Stack>
                        </Stack>
                    </Stack>
                    {loading ? <Skeleton variant="rounded" height={240} /> : <MonthlyAreaChart series={monthly.series} labels={monthly.labels} />}
                </Paper>

                {/* ===== Dzielnice z mini-zdjęciami ===== */}
                <Typography variant="h5" fontWeight={800} sx={{ mb: 1.5 }}>
                    {t('pages.stats.districtsTitle')}
                </Typography>
                <Stack spacing={1.75} sx={{ mb: 4 }}>
                    {loading && [1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={92} />)}
                    {!loading && districts.map((d) => {
                        // Prawdziwa fotografia dzielnicy z Wikimedia Commons (+ atrybucja)
                        const real = districtRealPhoto(d.district);
                        const photo = real?.url ?? categoryFallbackPhoto(d.district?.length ?? 1, 'other');
                        return (
                            <Paper key={d.district} sx={{
                                p: 2, borderRadius: '16px', border: '1px solid rgba(15,23,42,0.06)',
                                display: 'flex', gap: 2, alignItems: 'center',
                                flexDirection: { xs: 'column', sm: 'row' },
                            }}>
                                {/* Mini-zdjęcie dzielnicy — realne foto Commons + atrybucja */}
                                <Box sx={{
                                    position: 'relative',
                                    width: { xs: '100%', sm: 120 },
                                    height: 74,
                                    borderRadius: '12px',
                                    overflow: 'hidden',
                                    flexShrink: 0,
                                }}>
                                    <Box
                                        component="img"
                                        src={photo}
                                        alt={d.district}
                                        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                    />
                                    {real && (
                                        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
                                            <AttributionBadge text={real.attribution.replace('Fot. Wikimedia Commons', 'Commons')} />
                                        </Box>
                                    )}
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 0.75 }}>
                                        <Typography fontWeight={800}>{t(`districts.${d.district}`) === `districts.${d.district}` ? d.district : t(`districts.${d.district}`)}</Typography>
                                        <Stack direction="row" spacing={0.75}>
                                            <Chip size="small" label={t('pages.stats.districtReports', { count: d.total })} sx={{ fontWeight: 700 }} />
                                            <Chip size="small" label={`${d.resolved} ✓`} sx={{ fontWeight: 700, bgcolor: 'rgba(46,125,50,0.1)', color: '#2E7D32' }} />
                                            <Chip size="small" label={`${d.initiativesCompleted} `} sx={{ fontWeight: 700, bgcolor: 'rgba(20,184,166,0.1)', color: '#0D9488' }} />
                                        </Stack>
                                    </Stack>
                                    {/* Gradientowy bar dzielnicy */}
                                    <Box sx={{ position: 'relative', height: 12, borderRadius: 999, bgcolor: 'rgba(15,23,42,0.06)', overflow: 'hidden' }}>
                                        <Box sx={{
                                            position: 'absolute', inset: 0,
                                            width: `${Math.round((d.total / maxDistrictTotal) * 100)}%`,
                                            background: 'linear-gradient(90deg, #2DD4BF, #0D9488 60%, #1E3A8A)',
                                            borderRadius: 999,
                                            transition: 'width 0.8s ease',
                                        }} />
                                        {(d.resolutionRate || 0) > 0 && (
                                            <Box sx={{
                                                position: 'absolute', inset: 0,
                                                width: `${d.resolutionRate}%`,
                                                borderRight: '3px solid #0F172A',
                                                transition: 'width 0.8s ease',
                                            }} />
                                        )}
                                    </Box>
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        {t('pages.stats.avgResolution', { rate: d.resolutionRate ?? 0, inProgress: d.inProgress ?? 0, urgent: d.urgent ?? 0 })}
                                    </Typography>
                                </Box>
                            </Paper>
                        );
                    })}
                    {!loading && districts.length === 0 && (
                        <Alert severity="info">{t('pages.stats.districtsTitle')} — 0</Alert>
                    )}
                </Stack>

                {/* ===== Galeria sukcesów „Było / Stało się” ===== */}
                <Typography variant="h5" fontWeight={800} sx={{ mb: 0.5 }}>
                    {t('pages.stats.successTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 2 }}>
                    {t('pages.stats.successSubtitle')}
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2.5, mb: 4 }}>
                    {loading && [1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={280} />)}
                    {!loading && successes.map((s) => (
                        <Paper
                            key={s.complaint.id}
                            onClick={() => navigate(`/zgloszenie/${s.complaint.id}`)}
                            sx={{
                                borderRadius: '18px', overflow: 'hidden', cursor: 'pointer',
                                border: '1px solid rgba(15,23,42,0.06)', pb: 1.5,
                                '&:hover': { boxShadow: 'var(--shadow-card-hover)', transform: 'translateY(-3px)', transition: 'all 0.2s ease' },
                            }}
                        >
                            {/* Zdjęcie „BYŁO” — przed */}
                            <Box sx={{ position: 'relative' }}>
                                <ReportPhoto report={s.complaint} height={150} zoom={false} />
                                <Box sx={{
                                    position: 'absolute', top: 10, left: 10,
                                    bgcolor: 'var(--navy-deep)', color: '#fff',
                                    px: 1.25, py: 0.5, borderRadius: 999,
                                    fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.12em',
                                }}>
                                    BYŁO
                                </Box>
                            </Box>
                            {/* Zdjęcie „STAŁO SIĘ” — po (raport inicjatywy) */}
                            <Box sx={{ position: 'relative', mt: 1, px: 1.5 }}>
                                {s.afterUrl ? (
                                    <Box sx={{ position: 'relative' }}>
                                        <Box
                                            component="img"
                                            src={s.afterUrl}
                                            alt="STAŁO SIĘ"
                                            sx={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: '12px', display: 'block' }}
                                        />
                                        <Box sx={{
                                            position: 'absolute', top: 8, left: 8,
                                            bgcolor: '#2E7D32', color: '#fff',
                                            px: 1.25, py: 0.5, borderRadius: 999,
                                            fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.12em',
                                        }}>
                                            STAŁO SIĘ
                                        </Box>
                                    </Box>
                                ) : (
                                    <Box sx={{
                                        height: 120, borderRadius: '12px',
                                        bgcolor: 'rgba(46, 125, 50, 0.07)',
                                        border: '1px dashed rgba(46, 125, 50, 0.35)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        color: '#2E7D32', fontWeight: 800, fontSize: '0.78rem',
                                    }}>
                                        ✔ {t('status.RESOLVED')}
                                    </Box>
                                )}
                            </Box>
                            <Box sx={{ px: 1.75, pt: 1.5 }}>
                                <Typography variant="body2" fontWeight={800} sx={{
                                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                }}>
                                    {s.complaint.title}
                                </Typography>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                                    <Chip
                                        size="small"
                                        icon={<GroupsOutlinedIcon sx={{ fontSize: 13, color: '#0D9488 !important' }} />}
                                        label={`${s.volunteers ?? 0} ${t('pages.stats.volunteers')}`}
                                        sx={{ bgcolor: 'rgba(20, 184, 166, 0.1)', color: '#0D9488', fontWeight: 700, height: 22 }}
                                    />
                                    {s.points && (
                                        <Chip
                                            size="small"
                                            label={`+${s.points} pkt`}
                                            sx={{ bgcolor: 'rgba(251, 191, 36, 0.16)', color: '#B45309', fontWeight: 800, height: 22 }}
                                        />
                                    )}
                                    <Chip
                                        size="small"
                                        label={tCategory(s.complaint.category)}
                                        sx={{ fontWeight: 600, height: 22 }}
                                        variant="outlined"
                                    />
                                </Stack>
                            </Box>
                        </Paper>
                    ))}
                    {!loading && successes.length === 0 && (
                        <Alert severity="info" sx={{ gridColumn: '1 / -1' }}>{t('pages.stats.noSuccess')}</Alert>
                    )}
                </Box>

                {/* ===== Ostatnio rozwiązane + najpopularniejsze ===== */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: 4 }}>
                    <Paper sx={{ p: 2.5, borderRadius: '18px', border: '1px solid rgba(15,23,42,0.06)' }}>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                            <CheckCircleOutlineIcon sx={{ color: '#2E7D32' }} />
                            <Typography variant="h6" fontWeight={800}>{t('pages.stats.resolvedTitle')}</Typography>
                        </Stack>
                        <Stack spacing={1}>
                            {complaints.filter((c) => c.status === 'RESOLVED').slice(0, 4).map((c) => (
                                <Paper
                                    key={c.id}
                                    onClick={() => navigate(`/zgloszenie/${c.id}`)}
                                    sx={{ p: 1.5, borderRadius: '12px', cursor: 'pointer', '&:hover': { boxShadow: 'var(--shadow-card-hover)' }, bgcolor: 'var(--bg-secondary)' }}
                                >
                                    <Stack direction="row" spacing={1.5} alignItems="center">
                                        <Box sx={{ width: 54, height: 42, borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
                                            <ReportPhoto report={c} height={42} zoom={false} />
                                        </Box>
                                        <Typography variant="body2" fontWeight={700} sx={{ minWidth: 0, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                            {c.title}
                                        </Typography>
                                    </Stack>
                                </Paper>
                            ))}
                            {complaints.filter((c) => c.status === 'RESOLVED').length === 0 && (
                                <Typography variant="body2" color="text.secondary">{t('pages.stats.noSuccess')}</Typography>
                            )}
                        </Stack>
                    </Paper>

                    {/* Najpopularniejsze */}
                    <Paper sx={{ p: 2.5, borderRadius: '18px', border: '1px solid rgba(15,23,42,0.06)' }}>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                            <ArrowForwardIcon sx={{ color: 'var(--accent-turquoise-hover)' }} />
                            <Typography variant="h6" fontWeight={800}>{t('pages.stats.popularTitle')}</Typography>
                        </Stack>
                        <Stack spacing={1}>
                            {[...complaints]
                                .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
                                .slice(0, 4)
                                .map((c) => (
                                    <Paper
                                        key={c.id}
                                        onClick={() => navigate(`/zgloszenie/${c.id}`)}
                                        sx={{ p: 1.5, borderRadius: '12px', cursor: 'pointer', '&:hover': { boxShadow: 'var(--shadow-card-hover)' }, bgcolor: 'var(--bg-secondary)' }}
                                    >
                                        <Stack direction="row" spacing={1.5} alignItems="center">
                                            <Box sx={{ width: 54, height: 42, borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
                                                <ReportPhoto report={c} height={42} zoom={false} />
                                            </Box>
                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Typography variant="body2" fontWeight={700} sx={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                    {c.title}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Wyświetlenia: {c.viewCount || 0} · pilne: {c.urgentVotes || 0} {t('pages.stats.confirmations')}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    </Paper>
                                ))}
                        </Stack>
                    </Paper>
                </Box>

                {/* ===== Donut kategorii ===== */}
                <Typography variant="h5" fontWeight={800} sx={{ mb: 1.5 }}>
                    {t('pages.stats.categoriesTitle')}
                </Typography>
                <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: '18px', border: '1px solid rgba(15,23,42,0.06)', mb: 4 }}>
                    {loading ? <Skeleton variant="rounded" height={190} /> : <CategoryDonut data={donutData} />}
                </Paper>

                {/* Skuteczność ogółem */}
                {summary && (
                    <Paper sx={{ p: 3, borderRadius: '18px', bgcolor: 'var(--navy-deep)', color: '#fff', textAlign: 'center' }}>
                        <Typography sx={{ fontWeight: 800, fontSize: '1.15rem' }}>
                            {t('pages.stats.footerCta', { rate: resolvedRate })}
                        </Typography>
                        <Typography variant="caption" sx={{ opacity: 0.8 }}>
                            {t('pages.stats.footerThanks')}
                        </Typography>
                    </Paper>
                )}
            </Container>
        </Box>
    );
};

export default StatsPage;
