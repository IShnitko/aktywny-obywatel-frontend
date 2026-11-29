// RewardsPage.jsx — „Punkty, Nagrody i Rankingi” (gamifikacja portalu).
// Zakładki: Sklep nagród (wymiana za punkty + kod/QR), Top Mieszkańcy,
// Ranking Dzielnic. Publiczna; wymiana i saldo wymagają zalogowania.
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Container, Typography, Paper, Stack, Tabs, Tab, Button, Chip,
    Dialog, DialogContent, Divider, LinearProgress, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Alert, Skeleton, IconButton,
} from '@mui/material';
import RedeemIcon from '@mui/icons-material/Redeem';
import TrophyIcon from '@mui/icons-material/EmojiEvents';
import CoinIcon from '@mui/icons-material/Workspaces';
import CloseIcon from '@mui/icons-material/Close';
import { QRCodeSVG } from 'qrcode.react';

import { gamificationService, POINTS_RULES } from '../services/gamificationService';
import { useAuth } from '../context/AuthContext';

const MEDALS = ['', '', ''];

const RewardsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [tab, setTab] = useState(0);
    const [balance, setBalance] = useState(null);
    const [rewards, setRewards] = useState([]);
    const [redemptions, setRedemptions] = useState([]);
    const [topUsers, setTopUsers] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [redeeming, setRedeeming] = useState(null);
    const [voucher, setVoucher] = useState(null);
    const [error, setError] = useState(null);

    const refreshBalance = useCallback(() => {
        if (!user) {
            setBalance(null);
            return;
        }
        gamificationService.getBalance()
            .then(setBalance)
            .catch(() => setBalance(null));
        gamificationService.getMyRedemptions()
            .then(setRedemptions)
            .catch(() => setRedemptions([]));
    }, [user]);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const [rewardsData, usersData, districtsData] = await Promise.all([
                    gamificationService.getRewards(),
                    gamificationService.getLeaderboardUsers(20),
                    gamificationService.getLeaderboardDistricts(),
                ]);
                setRewards(rewardsData || []);
                setTopUsers(usersData || []);
                setDistricts(districtsData || []);
            } catch (err) {
                console.error('Nie udało się załadować gamifikacji:', err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- saldo z API synchronizujemy po zalogowaniu
    useEffect(() => { refreshBalance(); }, [refreshBalance]);

    const handleRedeem = async (reward) => {
        if (!user) {
            navigate('/logowanie', { state: { from: { pathname: '/nagrody' } } });
            return;
        }
        setRedeeming(reward.id);
        setError(null);
        try {
            const result = await gamificationService.redeem(reward.id);
            setVoucher(result);
            refreshBalance();
        } catch (err) {
            setError(err.response?.data?.error ?? 'Nie udało się wymienić nagrody');
        } finally {
            setRedeeming(null);
        }
    };

    const maxDistrictTotal = Math.max(1, ...districts.map((d) => d.totalComplaints));

    return (
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            {/* Nagłówek z saldem punktów */}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 1 }}>
                <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                         Punkty, nagrody i rankingi
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                        Aktywny Obywatel — zbieraj punkty i wymieniaj je na miejskie nagrody
                    </Typography>
                </Box>
                {balance && (
                    <Paper sx={{ px: 2.5, py: 1.5, borderRadius: '14px', bgcolor: 'var(--navy-deep)', color: '#fff', textAlign: 'center' }}>
                        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.1 }}>
                             {balance.balance} pkt
                        </Typography>
                        <Typography variant="caption" sx={{ opacity: 0.8 }}>
                            miejsce w rankingu: #{balance.rank} z {balance.usersWithPoints}
                        </Typography>
                    </Paper>
                )}
            </Stack>

            {/* Zasady zdobywania punktów */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
                {Object.entries(POINTS_RULES).map(([key, rule]) => (
                    <Chip key={key} size="small" sx={{ fontWeight: 700, bgcolor: 'var(--accent-soft)' }} label={`+${rule.amount} pkt — ${rule.label}`} />
                ))}
            </Stack>

            <Paper sx={{ borderRadius: 'var(--radius-card)', overflow: 'hidden' }}>
                <Tabs
                    value={tab}
                    onChange={(_, v) => setTab(v)}
                    variant="fullWidth"
                    sx={{
                        '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 52 },
                        '& .MuiTabs-indicator': { bgcolor: 'var(--accent-turquoise)', height: 3 },
                    }}
                >
                    <Tab label=" Sklep nagród" />
                    <Tab label=" Top Mieszkańcy" />
                    <Tab label=" Ranking Dzielnic" />
                </Tabs>

                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                    {/* ===== Sklep nagród ===== */}
                    {tab === 0 && (
                        <>
                            {error && <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
                            {!user && (
                                <Alert severity="info" sx={{ mb: 2 }}>
                                    Zaloguj się, aby wymieniać punkty na nagrody.
                                </Alert>
                            )}
                            {loading ? (
                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                                    {[1, 2, 3].map((i) => (
                                        <Skeleton key={i} variant="rounded" height={180} />
                                    ))}
                                </Box>
                            ) : (
                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                                    {rewards.map((reward) => {
                                        const affordable = balance && balance.balance >= reward.costPkt;
                                        return (
                                            <Paper
                                                key={reward.id}
                                                sx={{
                                                        p: 2.5,
                                                        height: '100%',
                                                        borderRadius: '16px',
                                                        border: '1px solid rgba(20, 184, 166, 0.25)',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        transition: 'transform 0.15s, box-shadow 0.15s',
                                                        '&:hover': { transform: 'translateY(-3px)', boxShadow: 'var(--shadow-card-hover)' },
                                                    }}
                                                >
                                                    <Typography sx={{ fontSize: '2.2rem', mb: 1 }}>{reward.icon}</Typography>
                                                    <Typography fontWeight={800} sx={{ lineHeight: 1.25 }}>
                                                        {reward.name}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, mb: 1.5, flex: 1 }}>
                                                        {reward.description}
                                                    </Typography>
                                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 'auto' }}>
                                                        <Chip
                                                            icon={<CoinIcon sx={{ fontSize: 15 }} />}
                                                            label={`${reward.costPkt} pkt`}
                                                            sx={{ fontWeight: 800, bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)' }}
                                                        />
                                                        <Button
                                                            size="small"
                                                            variant="contained"
                                                            disabled={redeeming === reward.id || !balance || balance.balance < reward.costPkt}
                                                            onClick={() => handleRedeem(reward)}
                                                            startIcon={<RedeemIcon />}
                                                            sx={{
                                                                bgcolor: affordable ? 'var(--accent-turquoise)' : undefined,
                                                                fontWeight: 800, textTransform: 'none',
                                                            }}
                                                        >
                                                            {redeeming === reward.id ? '…' : 'Odbierz nagrodę'}
                                                        </Button>
                                                    </Stack>
                                                </Paper>
                                        );
                                    })}
                                </Box>
                            )}

                            {/* Moje kupony */}
                            {user && redemptions.length > 0 && (
                                <>
                                    <Divider sx={{ my: 3 }} />
                                    <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                                         Moje kupony
                                    </Typography>
                                    <Stack spacing={1}>
                                        {redemptions.map((r) => (
                                            <Stack
                                                key={r.id}
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                sx={{ p: 1.5, borderRadius: '12px', bgcolor: 'rgba(20, 184, 166, 0.06)' }}
                                            >
                                                <Box>
                                                    <Typography variant="body2" fontWeight={700}>
                                                        {r.rewardIcon} {r.rewardName}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {new Date(r.createdAt).toLocaleString('pl-PL')}
                                                    </Typography>
                                                </Box>
                                                <Chip label={r.code} size="small" sx={{ fontFamily: 'monospace', fontWeight: 700 }} />
                                            </Stack>
                                        ))}
                                    </Stack>
                                </>
                            )}
                        </>
                    )}

                    {/* ===== Top Mieszkańcy ===== */}
                    {tab === 1 && (
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 800 }}>Miejsce</TableCell>
                                        <TableCell sx={{ fontWeight: 800 }}>Mieszkaniec</TableCell>
                                        <TableCell sx={{ fontWeight: 800 }}>Dzielnica</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800 }}>Rozwiązane</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800 }}>Akcje</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800 }}>Organizowane</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800 }}>Punkty</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {topUsers.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                Brak danych — bądź pierwszym aktywnym mieszkańcem!
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {topUsers.map((u, idx) => (
                                        <TableRow key={u.userId} hover>
                                            <TableCell sx={{ fontWeight: 800, fontSize: '1.05rem' }}>
                                                {MEDALS[idx] ?? `${idx + 1}.`}
                                            </TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>
                                                {u.firstName} {u.lastName}
                                            </TableCell>
                                            <TableCell>{u.district}</TableCell>
                                            <TableCell align="right">{u.solvedProblems}</TableCell>
                                            <TableCell align="right">{u.participations}</TableCell>
                                            <TableCell align="right">{u.organizedInitiatives}</TableCell>
                                            <TableCell align="right">
                                                <Chip size="small" label={`${u.points} pkt`} sx={{ fontWeight: 800, bgcolor: 'var(--accent-soft)' }} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}

                    {/* ===== Ranking Dzielnic ===== */}
                    {tab === 2 && (
                        <Stack spacing={2}>
                            {districts.map((d, idx) => (
                                <Paper key={d.district} sx={{ p: 2, borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                                        <Stack direction="row" spacing={1} alignItems="center">
                                            <Typography sx={{ fontSize: '1.2rem', fontWeight: 800, width: 36 }}>
                                                {MEDALS[idx] ?? `${idx + 1}.`}
                                            </Typography>
                                            <Typography fontWeight={800}>{d.district}</Typography>
                                        </Stack>
                                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                            <Chip size="small" label={`${d.totalComplaints} zgłoszeń`} sx={{ fontWeight: 700 }} />
                                            <Chip size="small" label={`${d.resolvedComplaints} ✓ rozwiązanych`} sx={{ fontWeight: 700, bgcolor: 'rgba(46,125,50,0.1)', color: '#2E7D32' }} />
                                            <Chip size="small" label={`${d.initiativesCompleted}  akcji`} sx={{ fontWeight: 700, bgcolor: 'rgba(20,184,166,0.1)', color: '#0D9488' }} />
                                        </Stack>
                                    </Stack>
                                    <LinearProgress
                                        variant="determinate"
                                        value={Math.round((d.totalComplaints / maxDistrictTotal) * 100)}
                                        sx={{
                                            height: 12,
                                            borderRadius: 999,
                                            bgcolor: 'rgba(15, 23, 42, 0.06)',
                                            '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #2DD4BF, #0D9488)' },
                                        }}
                                    />
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        Skuteczność rozwiązywania: {d.resolutionRate}%
                                    </Typography>
                                </Paper>
                            ))}
                        </Stack>
                    )}
                </Box>
            </Paper>

            {/* ===== Modal z kodem / QR odbitej nagrody ===== */}
            <Dialog open={Boolean(voucher)} onClose={() => setVoucher(null)} maxWidth="xs" fullWidth>
                <DialogContent sx={{ textAlign: 'center', py: 4, position: 'relative' }}>
                    <IconButton onClick={() => setVoucher(null)} sx={{ position: 'absolute', right: 10, top: 10 }}>
                        <CloseIcon />
                    </IconButton>
                    <Typography sx={{ fontSize: '3rem' }}>{voucher?.rewardIcon}</Typography>
                    <Typography variant="h6" fontWeight={800}>
                        {voucher?.rewardName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Pokaż kod lub QR w punkcie partnerskim
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                        {voucher && <QRCodeSVG value={voucher.code} size={160} level="M" />}
                    </Box>
                    <Chip
                        label={voucher?.code}
                        sx={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '1.05rem', py: 2.5, px: 1, bgcolor: 'var(--accent-soft)' }}
                    />
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
                        Kod jednorazowy • wygenerowany {voucher && new Date(voucher.createdAt).toLocaleString('pl-PL')}
                    </Typography>
                </DialogContent>
            </Dialog>
        </Container>
    );
};

export default RewardsPage;
