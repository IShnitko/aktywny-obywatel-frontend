// MyReportsPage.jsx — Moje zgłoszenia (/moje-zgloszenia): trzy zakładki —
// moje problemy, moje inicjatywy (organizator/uczestnik), moje punkty i nagrody.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Container, Typography, Stack, Card, CardContent, Chip, Button,
    Tab, Tabs, Paper, Skeleton, Alert, Divider,
} from '@mui/material';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import StarsOutlinedIcon from '@mui/icons-material/StarsOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AddIcon from '@mui/icons-material/Add';
import RedeemOutlinedIcon from '@mui/icons-material/RedeemOutlined';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { complaintService } from '../services/complaintService';
import { communityService } from '../services/communityService';
import { gamificationService } from '../services/gamificationService';

const MyReportsPage = () => {
    const { user } = useAuth();
    const { t, tStatus, tCategory } = useLanguage();
    const navigate = useNavigate();
    const [tab, setTab] = useState(0);
    const [loading, setLoading] = useState(true);
    const [myReports, setMyReports] = useState([]);
    const [myInitiatives, setMyInitiatives] = useState(null);
    const [points, setPoints] = useState(null);
    const [pointsHistory, setPointsHistory] = useState([]);

    useEffect(() => {
        if (!user) return undefined; // komponent pokazuje alert logowania — loading nieistotny
        let mounted = true;
        const safe = (p) => p.catch(() => null);
        Promise.all([
            safe(user?.id ? complaintService.getUserReports(user.id, 0, 50) : null),
            safe(communityService.getMyInitiatives()),
            safe(gamificationService.getBalance()),
            safe(gamificationService.getHistory()),
        ]).then(([reports, initiatives, balance, history]) => {
            if (!mounted) return;
            setMyReports(reports?.content || []);
            setMyInitiatives(initiatives || null);
            setPoints(balance || null);
            setPointsHistory(Array.isArray(history) ? history : (history?.events || []));
            setLoading(false);
        });
        return () => { mounted = false; };
    }, [user]);

    const initiativesList = useMemo(() => {
        if (!myInitiatives) return [];
        return [
            ...(myInitiatives.organized || myInitiatives.organizer || []).map((i) => ({ ...i, myRole: 'organizer' })),
            ...(myInitiatives.participated || myInitiatives.participant || []).map((i) => ({ ...i, myRole: 'participant' })),
        ];
    }, [myInitiatives]);

    if (!user) {
        return (
            <Container maxWidth="md" sx={{ py: 8 }}>
                <Alert severity="info">{t('pages.myReports.loginRequired')}</Alert>
            </Container>
        );
    }

    const addressLabel = (r) => r.address?.street
        ? `${r.address.street} ${r.address.houseNumber || ''}`.trim()
        : (r.address?.displayName || t('common.noAddress'));

    return (
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            <Typography variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                {t('pages.myReports.title')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, mb: 2 }}>
                {t('pages.myReports.subtitle')}
            </Typography>

            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, '& .MuiTab-root': { fontWeight: 800, textTransform: 'none' } }}>
                <Tab icon={<ReportProblemOutlinedIcon />} iconPosition="start" label={t('pages.myReports.tabProblems')} />
                <Tab icon={<GroupsOutlinedIcon />} iconPosition="start" label={t('pages.myReports.tabInitiatives')} />
                <Tab icon={<StarsOutlinedIcon />} iconPosition="start" label={t('pages.myReports.tabPoints')} />
            </Tabs>

            {loading ? (
                <Stack spacing={2}>
                    {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} variant="rounded" height={88} />)}
                </Stack>
            ) : (
                <>
                    {/* ZAKŁADKA 1: Moje problemy */}
                    {tab === 0 && (
                        myReports.length === 0 ? (
                            <Paper sx={{ textAlign: 'center', py: 8, borderRadius: '16px', border: '1px dashed rgba(15, 23, 42, 0.12)' }}>
                                <ReportProblemOutlinedIcon sx={{ fontSize: 42, color: '#94A3B8', mb: 1 }} />
                                <Typography fontWeight={700}>{t('pages.myReports.emptyProblems')}</Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => navigate('/nowe-zgloszenie')}
                                    sx={{ mt: 2, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                                >
                                    {t('pages.myReports.emptyProblemsCta')}
                                </Button>
                            </Paper>
                        ) : (
                            <Stack spacing={1.5}>
                                {myReports.map((r) => (
                                    <Card
                                        key={r.id}
                                        onClick={() => navigate(`/zgloszenie/${r.id}`)}
                                        sx={{ cursor: 'pointer', borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.06)', '&:hover': { boxShadow: 'var(--shadow-card-hover)' } }}
                                    >
                                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                            <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography fontWeight={700} noWrap>{r.title}</Typography>
                                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5, color: 'text.secondary' }}>
                                                        <LocationOnOutlinedIcon sx={{ fontSize: 14 }} />
                                                        <Typography variant="caption" noWrap>{addressLabel(r)}</Typography>
                                                        <Typography variant="caption">· {tCategory(r.category)}</Typography>
                                                    </Stack>
                                                </Box>
                                                <Chip
                                                    size="small"
                                                    label={tStatus(r.status)}
                                                    sx={{ bgcolor: 'rgba(20, 184, 166, 0.12)', color: '#0D9488', fontWeight: 800 }}
                                                />
                                            </Stack>
                                        </CardContent>
                                    </Card>
                                ))}
                            </Stack>
                        )
                    )}

                    {/* ZAKŁADKA 2: Moje inicjatywy */}
                    {tab === 1 && (
                        initiativesList.length === 0 ? (
                            <Paper sx={{ textAlign: 'center', py: 8, borderRadius: '16px', border: '1px dashed rgba(15, 23, 42, 0.12)' }}>
                                <GroupsOutlinedIcon sx={{ fontSize: 42, color: '#94A3B8', mb: 1 }} />
                                <Typography fontWeight={700}>{t('pages.myReports.emptyInitiatives')}</Typography>
                                <Button
                                    variant="contained"
                                    onClick={() => navigate('/inicjatywy')}
                                    sx={{ mt: 2, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                                >
                                    {t('pages.myReports.emptyInitiativesCta')}
                                </Button>
                            </Paper>
                        ) : (
                            <Stack spacing={1.5}>
                                {initiativesList.map((i) => (
                                    <Card
                                        key={`${i.id}-${i.myRole}`}
                                        onClick={() => i.complaintId && navigate(`/zgloszenie/${i.complaintId}`)}
                                        sx={{ cursor: 'pointer', borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.06)', '&:hover': { boxShadow: 'var(--shadow-card-hover)' } }}
                                    >
                                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                            <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography fontWeight={700}>{i.title}</Typography>
                                                    {i.startsAt && (
                                                        <Typography variant="caption" color="text.secondary">
                                                            {new Date(i.startsAt).toLocaleString('pl-PL')}
                                                        </Typography>
                                                    )}
                                                </Box>
                                                <Chip
                                                    size="small"
                                                    label={i.myRole === 'organizer' ? t('pages.myReports.roleOrganizer') : t('pages.myReports.roleParticipant')}
                                                    sx={{
                                                        fontWeight: 800,
                                                        bgcolor: i.myRole === 'organizer' ? 'rgba(124, 58, 237, 0.1)' : 'rgba(20, 184, 166, 0.12)',
                                                        color: i.myRole === 'organizer' ? '#6D28D9' : '#0D9488',
                                                    }}
                                                />
                                            </Stack>
                                        </CardContent>
                                    </Card>
                                ))}
                            </Stack>
                        )
                    )}

                    {/* ZAKŁADKA 3: Moje punkty i nagrody */}
                    {tab === 2 && (
                        <Stack spacing={2}>
                            <Paper sx={{ p: 3, borderRadius: '16px', bgcolor: 'var(--navy-deep)', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                                <Box>
                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 800, letterSpacing: '0.08em' }}>
                                        {t('pages.myReports.pointsTitle').toUpperCase()}
                                    </Typography>
                                    <Typography sx={{ fontWeight: 900, fontSize: '2.2rem' }}>
                                        {points?.balance ?? 0} <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>pkt</span>
                                    </Typography>
                                </Box>
                                <Button
                                    variant="contained"
                                    component="a"
                                    href="/nagrody"
                                    startIcon={<RedeemOutlinedIcon />}
                                    sx={{ bgcolor: '#2DD4BF', color: '#0F172A', fontWeight: 800, textTransform: 'none', '&:hover': { bgcolor: '#5EEAD4' } }}
                                >
                                    {t('pages.myReports.rewardsCta')}
                                </Button>
                            </Paper>

                            <Paper sx={{ p: 2.5, borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                    {t('pages.myReports.pointsHistory')}
                                </Typography>
                                {pointsHistory.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">
                                        {t('common.loading')}
                                    </Typography>
                                ) : (
                                    <Stack divider={<Divider />} spacing={1}>
                                        {pointsHistory.slice(0, 12).map((h, idx) => (
                                            <Stack key={idx} direction="row" justifyContent="space-between" alignItems="center">
                                                <Typography variant="body2">{h.description ?? h.reason ?? '—'}</Typography>
                                                <Chip size="small" label={`+${h.amount ?? h.points ?? 0}`} sx={{ fontWeight: 800, bgcolor: 'rgba(46, 125, 50, 0.1)', color: '#2E7D32' }} />
                                            </Stack>
                                        ))}
                                    </Stack>
                                )}
                            </Paper>
                        </Stack>
                    )}
                </>
            )}
        </Container>
    );
};

export default MyReportsPage;
