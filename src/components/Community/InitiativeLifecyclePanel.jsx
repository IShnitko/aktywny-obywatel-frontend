// InitiativeLifecyclePanel.jsx — 6-etapowy cykl życia inicjatywy mieszkańców
// (spec, rozdział 5): NONE → PROPOSING → AUTO_VERIFICATION → PENDING_ADMIN_APPROVAL
// → VOTING_ACTIVE → APPROVED_EVENT → COMPLETED (lub REJECTED).
// Stan trzymany w localStorage per zgłoszenie; realne wywołania backendu
// tam, gdzie pasują: głosowanie konsultacji, udział, decyzje moderacji, punkty.
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box, Stack, Typography, Paper, Button, Chip, TextField, Divider, Alert,
    LinearProgress, IconButton, CircularProgress, MenuItem, Switch, FormControlLabel,
    alpha,
} from '@mui/material';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import ConstructionOutlinedIcon from '@mui/icons-material/ConstructionOutlined';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import WhereToVoteOutlinedIcon from '@mui/icons-material/WhereToVoteOutlined';
import PersonPinCircleOutlinedIcon from '@mui/icons-material/PersonPinCircleOutlined';

import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { communityService } from '../../services/communityService';
import { complaintService } from '../../services/complaintService';
import { gamificationService, POINTS_RULES } from '../../services/gamificationService';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import dayjs from 'dayjs';
import { STAGES, loadLifecycle, saveLifecycle, emptyState, isOfficeAccount, voteOutcome } from '../../utils/initiativeLifecycle';
import { useLifecycleVersion } from '../../hooks/useLifecycleVersion';
import { adminService } from '../../services/adminService';
import validateProposal from '../../utils/textValidator';
import BeforeAfterSlider from '../Home/sections/BeforeAfterSlider';

const H = (hours) => hours * 3600 * 1000;

const formatDateTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${d.toLocaleDateString('pl-PL')}, ${d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`;
};

/** Nagłówek sekcji z ikoną w kolorowej podkładce. */
const SectionIcon = (props) => {
    const IconComp = props.icon;
    return (
        <Box sx={{
            width: 44, height: 44, borderRadius: '13px', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            bgcolor: alpha(props.color || '#14B8A6', 0.13), color: props.color || '#14B8A6',
        }}>
            <IconComp fontSize="small" />
        </Box>
    );
};

/** Pasek wyniku głosowania. */
const VoteBar = ({ label, count, total, color }) => {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return (
        <Box>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }}>
                    {pct}% · {count}
                </Typography>
            </Stack>
            <LinearProgress
                variant="determinate"
                value={pct}
                sx={{ height: 9, borderRadius: 999, bgcolor: 'rgba(15,23,42,0.07)', '& .MuiLinearProgress-bar': { bgcolor: color } }}
            />
        </Box>
    );
};

const InitiativeLifecyclePanel = ({ complaint, complaintId, onResolved }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [state, setState] = useState(() => loadLifecycle(complaintId));
    // Reaktywność: decyzja urzędu (zatwierdzenie / sprzeciw / głos) w innym miejscu
    // portalu natychmiast odświeża panel — magazyn cyklu podnosi wersję na każdy zapis.
    const lifecycleVersion = useLifecycleVersion();
    useEffect(() => {
        setState(loadLifecycle(complaintId));
    }, [complaintId, lifecycleVersion]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const office = isOfficeAccount(user);
    const isOrganizer = Boolean(user && state.proposal && state.proposal.organizerEmail === user.email);

    const update = useCallback((changes) => {
        setState((prev) => {
            const next = { ...prev, ...changes };
            saveLifecycle(complaintId, next);
            return next;
        });
    }, [complaintId]);

    // =====================================================================
    // ETAP 2 → 3: wysłanie propozycji + automatyczna weryfikacja systemu
    // =====================================================================
    const [proposalForm, setProposalForm] = useState({
        title: '',
        plan: '',
        participants: 10,
        place: '',
        dateTime: '',
        tools: '',
    });
    const [verdict, setVerdict] = useState(null);

    const submitProposal = () => {
        const result = validateProposal(proposalForm);
        if (!result.ok) {
            setVerdict({ ok: false, reason: result.reason });
            return;
        }
        setVerdict({ ok: true });
        setBusy(true);
        // Symulacja chwili pracy walidatora → status „oczekuje na akceptację”
        setTimeout(() => {
            update({
                stage: STAGES.PENDING_ADMIN_APPROVAL,
                autoVerdict: 'PASSED',
                proposal: {
                    ...proposalForm,
                    participants: Number(proposalForm.participants),
                    organizerName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : 'Mieszkaniec',
                    organizerEmail: user?.email || null,
                },
            });
            setBusy(false);
        }, 1200);
    };

    // =====================================================================
    // ETAP 3: decyzja urzędu / admina
    // =====================================================================
    const decide = async (accept) => {
        setBusy(true);
        setError(null);
        try {
            if (accept) {
                // Konsultacja w backendzie: głosowanie mieszkańców zapisze się naprawdę
                await communityService.startConsultation(complaintId).catch(() => {});
                update({ stage: STAGES.VOTING_ACTIVE, votes: { tak: 0, nie: 0 } });
            } else {
                update({ stage: STAGES.REJECTED, rejectedReason: 'Inicjatywa odrzucona przez urząd / administratora.' });
            }
        } catch (err) {
            setError(err.response?.data?.error ?? 'Nie udało się zapisać decyzji');
        } finally {
            setBusy(false);
        }
    };

    // =====================================================================
    // ETAP 4: głosowanie mieszkańców (Tak = POSSIBLE_BY_RESIDENTS, Nie = NEEDS_INSTITUTION)
    // =====================================================================
    const vote = async (option) => {
        setBusy(true);
        setError(null);
        try {
            const backendOption = option === 'tak' ? 'POSSIBLE_BY_RESIDENTS' : 'NEEDS_INSTITUTION';
            await communityService.vote(complaintId, backendOption);
            let votes = { ...state.votes, [option]: (state.votes[option] || 0) + 1 };
            // Prawdziwe liczniki z konsultacji backendu (głos można zmienić)
            try {
                const assessment = await communityService.getAssessment(complaintId);
                const v = assessment?.votes;
                if (v && ((v.possible || 0) + (v.needsInstitution || 0)) > 0) {
                    votes = { tak: v.possible || 0, nie: v.needsInstitution || 0 };
                }
            } catch {
                // brak konsultacji w backendzie — liczymy lokalnie
            }
            update({ myVote: option, votes });
            // +5 pkt za oddany głos (idempotentne w backendzie)
            gamificationService.award('VOTE', complaintId).catch(() => {});
        } catch (err) {
            setError(err.response?.data?.error ?? 'Nie udało się zapisać głosu');
        } finally {
            setBusy(false);
        }
    };

    // Synchronizacja liczników z backendu (konsultacja), jeśli istnieje
    useEffect(() => {
        if (state.stage !== STAGES.VOTING_ACTIVE) return;
        let mounted = true;
        communityService.getAssessment(complaintId)
            .then((assessment) => {
                if (!mounted || !assessment || !assessment.votes) return;
                const v = assessment.votes;
                const total = (v.possible || 0) + (v.needsInstitution || 0);
                if (total > 0) {
                    update({ votes: { tak: v.possible || 0, nie: v.needsInstitution || 0 } });
                }
            })
            .catch(() => {});
        return () => { mounted = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.stage, complaintId]);

    const closeVoting = async (force = false) => {
        setBusy(true);
        setError(null);
        try {
            const outcome = force ? 'approved' : voteOutcome(state.votes);
            if (outcome !== 'approved') {
                update({ stage: STAGES.REJECTED, rejectedReason: 'Brak kworum lub przewagi głosów „Tak” — inicjatywa nie wystartowała.' });
                setBusy(false);
                return;
            }
            // Urząd akceptuje kwalifikację i tworzy realną inicjatywę w backendzie
            let backendId = null;
            const isAdmin = office;
            if (isAdmin) {
                await communityService.acceptQualification(complaintId).catch(() => {});
            }
            try {
                const payload = {
                    title: state.proposal.title,
                    description: `${state.proposal.plan}${state.proposal.tools ? `\n\nNarzędzia/materiały: ${state.proposal.tools}` : ''}`,
                    startsAt: new Date(state.proposal.dateTime).toISOString(),
                    durationMinutes: 180,
                    lat: complaint?.address?.latitude ?? null,
                    lon: complaint?.address?.longitude ?? null,
                    meetingPlace: state.proposal.place,
                    minParticipants: Math.max(1, Number(state.proposal.participants) || 1),
                };
                const created = await communityService.createInitiative(complaintId, payload);
                backendId = created?.id ?? null;
            } catch {
                // brak kwalifikacji w backendzie / limity — kontynuujemy lokalnie
            }
            update({
                stage: STAGES.APPROVED_EVENT,
                closedReason: 'approved',
                backendInitiativeId: backendId,
                checkInCode: String(Math.floor(100000 + Math.random() * 900000)),
            });
        } catch (err) {
            setError(err.response?.data?.error ?? 'Nie udało się zamknąć głosowania');
        } finally {
            setBusy(false);
        }
    };

    // =====================================================================
    // ETAP 5: hub akcji — udział i potwierdzenie obecności (check-in)
    // =====================================================================
    const joinAction = async () => {
        if (!user) {
            navigate('/logowanie', { state: { from: { pathname: `/zgloszenie/${complaintId}` } } });
            return;
        }
        const already = state.participants.some((p) => p.email === user.email);
        if (already) return;
        setBusy(true);
        try {
            if (state.backendInitiativeId) {
                await communityService.declareParticipation(state.backendInitiativeId, 'YES').catch(() => {});
            }
            update({
                participants: [
                    ...state.participants,
                    { email: user.email, name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email, joinedAt: new Date().toISOString(), checkedIn: false, checkInMethod: null, presentByOrganizer: false },
                ],
            });
        } finally {
            setBusy(false);
        }
    };

    const startRollCall = () => {
        update({
            rollCall: true,
            checkInCode: state.checkInCode || String(Math.floor(100000 + Math.random() * 900000)),
        });
    };

    const distanceMeters = (lat1, lng1, lat2, lng2) => {
        if ([lat1, lng1, lat2, lng2].some((v) => v == null)) return Infinity;
        const R = 6371000;
        const toRad = (x) => (x * Math.PI) / 180;
        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(a));
    };

    const checkInByGeo = () => {
        if (!navigator.geolocation) {
            setError('Twoja przeglądarka nie wspiera geolokalizacji — użyj kodu od organizatora.');
            return;
        }
        setBusy(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const dist = distanceMeters(
                    pos.coords.latitude, pos.coords.longitude,
                    complaint?.address?.latitude, complaint?.address?.longitude,
                );
                setBusy(false);
                if (dist > 400) {
                    setError(`Jesteś za daleko od miejsca zbiórki (${Math.round(dist)} m). Podejdź bliżej albo użyj kodu organizatora.`);
                    return;
                }
                confirmMyCheckIn('geo');
            },
            () => {
                setBusy(false);
                setError('Nie udało się pobrać lokalizacji — wpisz kod od organizatora.');
            },
            { timeout: 8000 },
        );
    };

    const [codeInput, setCodeInput] = useState('');
    const checkInByCode = () => {
        if (!state.checkInCode || codeInput.trim() !== state.checkInCode) {
            setError('Nieprawidłowy kod obecności — zapytaj organizatora.');
            return;
        }
        confirmMyCheckIn('code');
    };

    const confirmMyCheckIn = (method) => {
        setError(null);
        const nextParticipants = state.participants.map((p) =>
            p.email === user?.email ? { ...p, checkedIn: true, checkInMethod: method } : p,
        );
        update({ participants: nextParticipants });
        // +150 pkt za potwierdzony udział (idempotentne: refId = inicjatywa/zgłoszenie)
        gamificationService.award('JOIN_INITIATIVE', state.backendInitiativeId || complaintId)
            .catch(() => {});
    };

    const setPresence = (email, present) => {
        const nextParticipants = state.participants.map((p) =>
            p.email === email ? { ...p, presentByOrganizer: present, checkedIn: present ? true : p.checkedIn } : p,
        );
        update({ participants: nextParticipants });
    };

    const checkInOpen = useMemo(() => {
        if (state.rollCall) return true;
        if (!state.proposal?.dateTime) return false;
        // eslint-disable-next-line react-hooks/purity -- odczyt zegara jest tu intencjonalny
        return Date.now() > new Date(state.proposal.dateTime).getTime() - H(24);
    }, [state.rollCall, state.proposal]);

    // =====================================================================
    // ETAP 6: raport fotograficzny „BYŁO / STAŁO SIĘ”
    // =====================================================================
    const [reportForm, setReportForm] = useState({ description: '', files: [] });
    const [reportBusy, setReportBusy] = useState(false);
    // Podglądy plików raportu — blob URL tworzone raz na zmianę plików (bez wycieków)
    const reportPreviews = useMemo(
        () => reportForm.files.map((f) => ({ file: f, url: URL.createObjectURL(f) })),
        [reportForm.files],
    );
    useEffect(() => () => {
        reportPreviews.forEach((p) => URL.revokeObjectURL(p.url));
    }, [reportPreviews]);

    const finishInitiative = async () => {
        if (!reportForm.description.trim()) {
            setError('Dodaj krótki opis raportu końcowego.');
            return;
        }
        if (reportForm.files.length === 0) {
            setError('Dodaj co najmniej jedno zdjęcie „STAŁO SIĘ”.');
            return;
        }
        setReportBusy(true);
        setError(null);
        try {
            const photoUrls = [];
            for (const file of reportForm.files) {
                try {
                    const att = await complaintService.addAttachment(complaintId, file);
                    photoUrls.push(`/api/complaints/attachments/${att.id}/download`);
                } catch {
                    // plik nie wgrał się do MinIO/dysku — pomiń
                }
            }
            update({
                stage: STAGES.COMPLETED,
                report: { description: reportForm.description, photoUrls },
            });
            // +300 pkt za organizację udanej inicjatywy z raportem
            gamificationService.award('ORGANIZE_SUCCESS', state.backendInitiativeId || complaintId)
                .catch(() => {});
            if (onResolved) onResolved();
        } finally {
            setReportBusy(false);
        }
    };

    // =====================================================================
    // Urząd/admin: sprzeciw instytucji podczas głosowania (S4) — prerywa
    // samorganizację z uzasadnieniem; zgłoszenie idzie do instytucji.
    // =====================================================================
    const [objectionOpen, setObjectionOpen] = useState(false);
    const [objectionReason, setObjectionReason] = useState('');

    const rejectWithObjection = () => {
        if (!objectionReason.trim()) {
            setError('Podaj uzasadnienie sprzeciwu instytucji.');
            return;
        }
        update({
            stage: STAGES.REJECTED,
            rejectedReason: `Sprzeciw instytucji: ${objectionReason.trim()}`,
        });
        setObjectionOpen(false);
        setObjectionReason('');
        toast.success('Sprzeciw instytucji zapisany — inicjatywa odrzucona z uzasadnieniem.');
    };

    // =====================================================================
    // Urząd/admin: weryfikacja raportu końcowego (COMPLETED) — oznaczenie
    // zgłoszenia jako ROZWIĄZANE w bazie + potwierdzenie raportu (WF-67).
    // =====================================================================
    const [verifying, setVerifying] = useState(false);
    const verifyReportAndResolve = async () => {
        setVerifying(true);
        try {
            if (state.backendInitiativeId) {
                await communityService.verifyReport(state.backendInitiativeId, true).catch(() => {});
            }
            await adminService.updateReportStatus(complaintId, 'RESOLVED',
                'Raport inicjatywy mieszkańców zweryfikowany przez urząd — problem rozwiązany.');
            toast.success('Raport zweryfikowany — zgłoszenie oznaczone jako ROZWIĄZANE.');
            if (onResolved) onResolved();
        } catch (err) {
            setError(err.response?.data?.message ?? 'Nie udało się zweryfikować raportu');
        } finally {
            setVerifying(false);
        }
    };

    // =====================================================================
    // Urząd/admin na etapie NONE: może SAM utworzyć propozycję inicjatywy
    // (prefill ze zgłoszenia) albo natychmiast otworzyć głosowanie — pełna
    // kontrola cyklu bez czekania na mieszkańca (prośba użytkownika).
    // =====================================================================
    const officeCreateProposal = () => {
        setProposalForm((f) => ({
            ...f,
            title: complaint?.title ? `Inicjatywa: ${complaint.title}` : (f.title || 'Inicjatywa urzędu'),
            plan: `Propozycja przygotowana przez urząd. Plan działania:
1) ${complaint?.description ? complaint.description.slice(0, 120) : 'Omówienie zadania'}
2) Podział ról i terminów
3) Wspólne wykonanie i raport „BYŁO / STAŁO SIĘ”.`,
            place: complaint?.address?.street ? `przy ${complaint.address.street}` : f.place,
            organizerName: user ? `${user.firstName || 'Urząd'} ${user.lastName || ''}`.trim() || user.email : 'Urząd',
            organizerEmail: user?.email || null,
        }));
        update({ stage: STAGES.PROPOSING });
    };

    const officeQuickStartVoting = async () => {
        setBusy(true);
        setError(null);
        try {
            // uruchom realną konsultację w backendzie (głosy mieszkańców zapiszą się)
            await communityService.startConsultation(complaintId).catch(() => {});
            update({
                stage: STAGES.VOTING_ACTIVE,
                votes: { tak: 0, nie: 0 },
                proposal: {
                    title: complaint?.title ? `Inicjatywa: ${complaint.title}` : 'Inicjatywa urzędu',
                    plan: 'Inicjatywa otwarta bezpośrednio przez urząd — mieszkańcy głosują nad samodzielnym rozwiązaniem problemu.',
                    participants: 10,
                    place: complaint?.address?.street ? `przy ${complaint.address.street}` : 'Wrocław',
                    dateTime: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
                    tools: '',
                    organizerName: 'Urząd Miasta Wrocławia',
                    organizerEmail: user?.email || null,
                },
            });
            toast.success('Głosowanie mieszkańców otwarte — urząd utworzył inicjatywę.');
        } catch (err) {
            setError(err.response?.data?.error ?? 'Nie udało się otworzyć głosowania');
        } finally {
            setBusy(false);
        }
    };

    const resetLifecycle = () => {
        const fresh = emptyState();
        saveLifecycle(complaintId, fresh);
        setState(fresh);
        setVerdict(null);
    };

    // =====================================================================
    // Renderowanie etapów
    // =====================================================================
    const paperSx = {
        p: 2.5,
        border: '1px solid rgba(20, 184, 166, 0.25)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-card)',
    };

    const proposalSummary = state.proposal && (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
                <Chip size="small" icon={<GroupsOutlinedIcon />} label={`${state.proposal.participants} osób`} sx={{ fontWeight: 700 }} />
                <Chip size="small" icon={<PlaceOutlinedIcon />} label={state.proposal.place} sx={{ fontWeight: 600, maxWidth: 280 }} />
                <Chip size="small" icon={<EventOutlinedIcon />} label={formatDateTime(state.proposal.dateTime)} sx={{ fontWeight: 600 }} />
            </Stack>
            {state.proposal.tools && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <ConstructionOutlinedIcon sx={{ fontSize: 14 }} /> Narzędzia/materiały: {state.proposal.tools}
                </Typography>
            )}
        </Stack>
    );

    // ---------- ETAP 1: NONE ----------
    if (state.stage === STAGES.NONE) {
        return (
            <Paper sx={paperSx}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <SectionIcon icon={LightbulbOutlinedIcon} />
                    <Box sx={{ flex: 1 }}>
                        <Typography component="h2" variant="subtitle1" fontWeight={700}>
                            Inicjatywa mieszkańców
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Uważasz, że ten problem można rozwiązać wspólnie z sąsiadami?
                            Zaproponuj akcję sąsiedzką!
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2 }} alignItems={{ sm: 'center' }}>
                            {office ? (
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} useFlexGap flexWrap="wrap">
                                    <Button
                                        variant="contained"
                                        startIcon={<LightbulbOutlinedIcon />}
                                        onClick={officeCreateProposal}
                                        sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', px: 3, py: 1.4, borderRadius: '12px' }}
                                    >
                                        Utwórz propozycję inicjatywy (jako urząd)
                                    </Button>
                                    <Button
                                        variant="outlined"
                                        startIcon={<HowToVoteIcon />}
                                        onClick={officeQuickStartVoting}
                                        disabled={busy}
                                        sx={{ fontWeight: 800, textTransform: 'none', px: 3, py: 1.4, borderRadius: '12px', borderColor: 'var(--accent-turquoise)', color: 'var(--accent-turquoise-hover)' }}
                                    >
                                        Od razu otwórz głosowanie mieszkańców
                                    </Button>
                                </Stack>
                            ) : user ? (
                                <Button
                                    variant="contained"
                                    size="large"
                                    startIcon={<LightbulbOutlinedIcon />}
                                    onClick={() => update({ stage: STAGES.PROPOSING })}
                                    sx={{
                                        bgcolor: 'var(--accent-turquoise)', fontWeight: 800, fontSize: '1rem',
                                        textTransform: 'none', px: 4, py: 1.6, borderRadius: '14px',
                                        boxShadow: 'var(--shadow-cta)',
                                        '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                                    }}
                                >
                                    Zaproponuj inicjatywę
                                </Button>
                            ) : (
                                <Button
                                    variant="contained"
                                    size="large"
                                    startIcon={<LightbulbOutlinedIcon />}
                                    onClick={() => navigate('/logowanie', { state: { from: { pathname: `/zgloszenie/${complaintId}` } } })}
                                    sx={{
                                        bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none',
                                        px: 4, py: 1.6, borderRadius: '14px',
                                    }}
                                >
                                    Zaproponuj inicjatywę
                                </Button>
                            )}
                            <Typography variant="caption" color="text.secondary">
                                Po weryfikacji i akceptacji urzędu mieszkańcy zagłosują o akcji
                            </Typography>
                        </Stack>
                    </Box>
                </Stack>
            </Paper>
        );
    }

    // ---------- ETAP 2: PROPOSING (formularz + auto-weryfikacja) ----------
    if (state.stage === STAGES.PROPOSING) {
        return (
            <Paper sx={paperSx}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                    <SectionIcon icon={LightbulbOutlinedIcon} />
                    <Typography variant="subtitle1" fontWeight={700}>
                        Zaproponuj inicjatywę — plan działania
                    </Typography>
                </Stack>

                <Stack spacing={1.75}>
                    <TextField
                        label="Tytuł inicjatywy"
                        value={proposalForm.title}
                        onChange={(e) => setProposalForm((f) => ({ ...f, title: e.target.value }))}
                        fullWidth
                        placeholder="np. Wspólne sprzątanie skwerku przy Słodowej"
                    />
                    <TextField
                        label="Tytuł i plan działania (Jak to zrobimy?)"
                        value={proposalForm.plan}
                        onChange={(e) => setProposalForm((f) => ({ ...f, plan: e.target.value }))}
                        fullWidth
                        multiline
                        minRows={3}
                        placeholder="Opisz krok po kroku: co robimy, jak podzielimy zadania, ile potrwa akcja…"
                        helperText="Min. 30 znaków — system weryfikuje sensowność opisu"
                    />
                    <Stack direction="row" spacing={1.75}>
                        <TextField
                            select
                            label="Ile osób potrzeba"
                            value={proposalForm.participants}
                            onChange={(e) => setProposalForm((f) => ({ ...f, participants: e.target.value }))}
                            sx={{ width: 180 }}
                        >
                            {[5, 10, 15, 20, 30, 50].map((n) => (
                                <MenuItem key={n} value={n}>{n} osób</MenuItem>
                            ))}
                        </TextField>
                        {/* Красивый календарь MUI X — вместо системного пикера */}
                        <DateTimePicker
                            label="Kiedy (data i godzina)"
                            value={proposalForm.dateTime ? dayjs(proposalForm.dateTime) : null}
                            onChange={(v) => setProposalForm((f) => ({ ...f, dateTime: v ? v.format('YYYY-MM-DDTHH:mm') : '' }))}
                            ampm={false}
                            format="DD.MM.YYYY HH:mm"
                            views={['day', 'hours', 'minutes']}
                            minDate={dayjs()}
                            maxDate={dayjs().add(60, 'day')}
                            slotProps={{
                                textField: { fullWidth: true, size: 'medium' },
                                popper: { placement: 'bottom-start' },
                                toolbar: { hidden: false, toolbarPlaceholder: 'Wybierz dzień' },
                                desktopPaper: { sx: { borderRadius: '14px', border: '1px solid rgba(20, 184, 166, 0.3)', boxShadow: 'var(--shadow-card-hover)' } },
                            }}
                            sx={{
                                width: '100%',
                                '& .MuiOutlinedInput-root': { borderRadius: '12px' },
                            }}
                        />
                    </Stack>
                    <TextField
                        label="Gdzie się spotykamy"
                        value={proposalForm.place}
                        onChange={(e) => setProposalForm((f) => ({ ...f, place: e.target.value }))}
                        fullWidth
                        placeholder="np. Pod wejściem do parku, ul. Świdnicka"
                    />
                    <TextField
                        label="Potrzebne narzędzia / materiały"
                        value={proposalForm.tools}
                        onChange={(e) => setProposalForm((f) => ({ ...f, tools: e.target.value }))}
                        fullWidth
                        placeholder="np. rękawice, worki, grabie — co każdy ma zabrać?"
                    />
                </Stack>

                {verdict && !verdict.ok && (
                    <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                        <strong>Weryfikacja automatyczna nie przeszła.</strong><br />
                        {verdict.reason}
                    </Alert>
                )}
                {verdict?.ok && busy && (
                    <Alert severity="info" icon={<CircularProgress size={18} />} sx={{ mt: 2, borderRadius: 2 }}>
                        Weryfikacja automatyczna… sprawdzam treść, długość i spam.
                    </Alert>
                )}
                {error && <Alert severity="warning" sx={{ mt: 2 }}>{error}</Alert>}

                <Stack direction="row" spacing={1.5} sx={{ mt: 2.5 }}>
                    <Button onClick={() => update({ stage: STAGES.NONE })} sx={{ textTransform: 'none' }}>
                        Anuluj
                    </Button>
                    <Button
                        variant="contained"
                        onClick={submitProposal}
                        disabled={busy}
                        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <HowToVoteIcon />}
                        sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                    >
                        Wyślij do weryfikacji
                    </Button>
                </Stack>
            </Paper>
        );
    }

    // ---------- ETAP 3: PENDING_ADMIN_APPROVAL ----------
    if (state.stage === STAGES.PENDING_ADMIN_APPROVAL) {
        return (
            <Paper sx={{ ...paperSx, borderColor: 'rgba(245, 158, 11, 0.4)' }}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <SectionIcon icon={ScheduleOutlinedIcon} color="#F59E0B" />
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" fontWeight={700}>
                            Inicjatywa oczekuje na akceptację urzędu
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Inicjatywa została zaproponowana przez{' '}
                            <strong>{state.proposal?.organizerName}</strong> i przeszła weryfikację
                            automatyczną. Oczekuje na akceptację Urzędu / Administratora przed
                            rozpoczęciem głosowania mieszkańców.
                        </Typography>
                        {proposalSummary}
                        {state.proposal?.plan && (
                            <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap', color: 'text.secondary' }}>
                                „{state.proposal.plan}”
                            </Typography>
                        )}

                        {office && (
                            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
                                <Button
                                    variant="contained"
                                    color="success"
                                    startIcon={<CheckCircleOutlineIcon />}
                                    disabled={busy}
                                    onClick={() => decide(true)}
                                    sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
                                >
                                    Zatwierdź i otwórz głosowanie
                                </Button>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<CancelOutlinedIcon />}
                                    disabled={busy}
                                    onClick={() => decide(false)}
                                    sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
                                >
                                    Odrzuć inicjatywę
                                </Button>
                            </Stack>
                        )}
                        {!office && (
                            <Chip
                                size="small"
                                icon={<ScheduleOutlinedIcon />}
                                label="Urząd / administrator decyduje o starcie głosowania"
                                sx={{ mt: 2, bgcolor: 'rgba(245, 158, 11, 0.12)', color: '#B45309', fontWeight: 700 }}
                            />
                        )}
                        {error && <Alert severity="warning" sx={{ mt: 1.5 }}>{error}</Alert>}
                    </Box>
                </Stack>
            </Paper>
        );
    }

    // ---------- ETAP 4: VOTING_ACTIVE ----------
    if (state.stage === STAGES.VOTING_ACTIVE) {
        const total = (state.votes.tak || 0) + (state.votes.nie || 0);
        return (
            <Paper sx={{ ...paperSx, borderColor: 'rgba(20, 184, 166, 0.45)' }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                    <SectionIcon icon={HowToVoteIcon} />
                    <Typography variant="subtitle1" fontWeight={700}>
                        Głosowanie mieszkańców o inicjatywę
                    </Typography>
                    <Chip
                        size="small"
                        icon={<ScheduleOutlinedIcon />}
                        label="Głosowanie trwa"
                        sx={{ bgcolor: 'rgba(20, 184, 166, 0.12)', fontWeight: 700 }}
                    />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                    Urząd zatwierdził propozycję <strong>{state.proposal?.organizerName}</strong>.
                    Zamknij głosowanie, by wystartować akcję.
                </Typography>
                {proposalSummary}

                <Stack spacing={1.25} sx={{ my: 2 }}>
                    <VoteBar label="Tak — Popieram inicjatywę mieszkańców (zróbmy to sami)" count={state.votes.tak || 0} total={total} color="#059669" />
                    <VoteBar label="Nie — Zadanie wymaga interwencji służb miejskich" count={state.votes.nie || 0} total={total} color="#D97706" />
                </Stack>

                {error && <Alert severity="warning" sx={{ mb: 1.5 }}>{error}</Alert>}

                {/* Formularz sprzeciwu instytucji (tylko urząd) */}
                {office && objectionOpen && (
                    <Box sx={{ mt: 1.5, p: 2, border: '1px dashed', borderColor: '#D97706', borderRadius: '12px', bgcolor: 'rgba(245, 158, 11, 0.06)' }}>
                        <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                            Uzasadnienie sprzeciwu instytucji
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            minRows={2}
                            placeholder="np. Wymaga ciężkiego sprzętu / planowany remont miejski / teren objęty rewitalizacją…"
                            value={objectionReason}
                            onChange={(e) => setObjectionReason(e.target.value)}
                        />
                        <Stack direction="row" spacing={1.25} sx={{ mt: 1.25 }}>
                            <Button variant="contained" color="warning" onClick={rejectWithObjection} sx={{ fontWeight: 800, textTransform: 'none' }}>
                                Zapisz sprzeciw i odrzuć propozycję
                            </Button>
                            <Button onClick={() => setObjectionOpen(false)} sx={{ textTransform: 'none' }}>
                                Anuluj
                            </Button>
                        </Stack>
                    </Box>
                )}

                {office ? (
                    <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                        {/* Urząd nie głosuje — patrzy na wyniki i może zatwierdzić wcześniej */}
                        <Button
                            variant="contained"
                            color="success"
                            onClick={() => closeVoting(true)}
                            disabled={busy}
                            sx={{ fontWeight: 800, textTransform: 'none' }}
                        >
                            Zatwierdź kwalifikację — przekaż mieszkańcom do realizacji
                        </Button>
                        <Button
                            variant="outlined"
                            onClick={() => closeVoting(false)}
                            disabled={busy}
                            sx={{ fontWeight: 700, textTransform: 'none' }}
                        >
                            Zamknij bez zatwierdzenia
                        </Button>
                        <Button
                            variant="outlined"
                            color="warning"
                            onClick={() => setObjectionOpen((v) => !v)}
                            disabled={busy}
                            sx={{ fontWeight: 800, textTransform: 'none' }}
                        >
                            Zgłoś sprzeciw instytucji / przejmij przez Urząd
                        </Button>
                        <Typography variant="caption" color="text.secondary" sx={{ width: '100%' }}>
                            Konta urzędu / administracji nie głosują w konsultacjach mieszkańców.
                        </Typography>
                    </Stack>
                ) : user ? (
                    <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                        <Button
                            variant={state.myVote === 'tak' ? 'contained' : 'outlined'}
                            color="success"
                            disabled={busy}
                            onClick={() => vote('tak')}
                            startIcon={<ThumbUpAltOutlinedIcon />}
                            sx={{ fontWeight: 800, textTransform: 'none' }}
                        >
                            Tak — Popieram inicjatywę
                        </Button>
                        <Button
                            variant={state.myVote === 'nie' ? 'contained' : 'outlined'}
                            color="warning"
                            disabled={busy}
                            onClick={() => vote('nie')}
                            startIcon={<AccountBalanceOutlinedIcon />}
                            sx={{ fontWeight: 800, textTransform: 'none' }}
                        >
                            Nie — potrzebne służby miejskie
                        </Button>
                        {state.myVote && (
                            <Typography variant="caption" color="text.secondary" sx={{ width: '100%' }}>
                                Oddałeś głos „{state.myVote === 'tak' ? 'Tak' : 'Nie'}”. Głos możesz zmienić do końca głosowania. (+{POINTS_RULES.VOTE.amount} pkt)
                            </Typography>
                        )}
                    </Stack>
                ) : (
                    <Button
                        variant="contained"
                        onClick={() => navigate('/logowanie', { state: { from: { pathname: `/zgloszenie/${complaintId}` } } })}
                        sx={{ fontWeight: 800, textTransform: 'none' }}
                    >
                        Zaloguj się, aby oddać głos
                    </Button>
                )}
            </Paper>
        );
    }

    // ---------- ETAP 5: APPROVED_EVENT (hub akcji + check-in) ----------
    if (state.stage === STAGES.APPROVED_EVENT) {
        const me = state.participants.find((p) => p.email === user?.email);
        const presentCount = state.participants.filter((p) => p.checkedIn || p.presentByOrganizer).length;
        return (
            <Paper sx={{ ...paperSx, borderColor: 'rgba(5, 150, 105, 0.4)' }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                    <SectionIcon icon={GroupsOutlinedIcon} color="#059669" />
                    <Typography variant="subtitle1" fontWeight={700}>
                        Inicjatywa zatwierdzona — „{state.proposal?.title}”
                    </Typography>
                </Stack>
                {proposalSummary}
                <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap', color: 'text.secondary' }}>
                    {state.proposal?.plan}
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                    <Chip
                        icon={<GroupsOutlinedIcon />}
                        label={`Uczestnicy: ${state.participants.length} / ${state.proposal?.participants ?? '—'} osób`}
                        sx={{ fontWeight: 800, bgcolor: 'rgba(5, 150, 105, 0.1)', color: '#047857' }}
                    />
                    <Chip
                        icon={<PersonPinCircleOutlinedIcon />}
                        label={`Obecni na miejscu: ${presentCount}`}
                        sx={{ fontWeight: 700 }}
                    />
                </Stack>

                {/* Lista uczestników + pobyt u organizatora */}
                {state.participants.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            Lista uczestników
                        </Typography>
                        <Stack spacing={0.75}>
                            {state.participants.map((p) => (
                                <Stack
                                    key={p.email}
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    sx={{ p: 1, borderRadius: '10px', bgcolor: 'rgba(15, 23, 42, 0.03)' }}
                                >
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                        {p.name}
                                        {(p.checkedIn || p.presentByOrganizer) && (
                                            <Chip size="small" label="✓ obecny" sx={{ ml: 1, height: 18, fontSize: '0.6rem', fontWeight: 800, bgcolor: '#059669', color: '#fff' }} />
                                        )}
                                    </Typography>
                                    {isOrganizer && (
                                        <Stack direction="row" alignItems="center">
                                            <Typography variant="caption" sx={{ mr: 1, color: 'text.secondary' }}>Obecny?</Typography>
                                            <Switch
                                                size="small"
                                                checked={Boolean(p.presentByOrganizer)}
                                                onChange={(e) => setPresence(p.email, e.target.checked)}
                                            />
                                        </Stack>
                                    )}
                                </Stack>
                            ))}
                        </Stack>
                    </Box>
                )}

                {/* Dołącz do akcji */}
                {!office && user && !me && (
                    <Button
                        variant="contained"
                        onClick={joinAction}
                        disabled={busy}
                        startIcon={<GroupsOutlinedIcon />}
                        sx={{ bgcolor: '#059669', fontWeight: 800, textTransform: 'none', px: 3, '&:hover': { bgcolor: '#047857' } }}
                    >
                        Dołącz do akcji (będę uczestniczyć)
                    </Button>
                )}
                {!user && (
                    <Button
                        variant="contained"
                        onClick={() => navigate('/logowanie', { state: { from: { pathname: `/zgloszenie/${complaintId}` } } })}
                        sx={{ fontWeight: 800, textTransform: 'none' }}
                    >
                        Zaloguj się, aby dołączyć
                    </Button>
                )}

                {/* Blok potwierdzenia obecności (check-in) */}
                {me && !me.checkedIn && checkInOpen && (
                    <Box sx={{ mt: 2, p: 2, border: '1px dashed', borderColor: '#059669', borderRadius: '12px', bgcolor: 'rgba(5, 150, 105, 0.05)' }}>
                        <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                            Potwierdź obecność na miejscu
                        </Typography>
                        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap sx={{ alignItems: 'center' }}>
                            <Button
                                variant="contained"
                                size="small"
                                onClick={checkInByGeo}
                                disabled={busy}
                                startIcon={<WhereToVoteOutlinedIcon />}
                                sx={{ bgcolor: '#059669', fontWeight: 700, textTransform: 'none' }}
                            >
                                Jestem na miejscu (geolokalizacja)
                            </Button>
                            <TextField
                                size="small"
                                label="Kod od organizatora"
                                value={codeInput}
                                onChange={(e) => setCodeInput(e.target.value)}
                                sx={{ width: 190 }}
                                placeholder="6 cyfr"
                            />
                            <Button variant="outlined" size="small" onClick={checkInByCode} sx={{ fontWeight: 700, textTransform: 'none' }}>
                                Potwierdź kodem
                            </Button>
                        </Stack>
                    </Box>
                )}
                {me?.checkedIn && (
                    <Alert severity="success" sx={{ mt: 2, borderRadius: 2 }}>
                        <strong>Obecność potwierdzona!</strong> Po zakończeniu akcji organizator doda raport —
                        wtedy otrzymasz +{POINTS_RULES.JOIN_INITIATIVE.amount} pkt.
                    </Alert>
                )}

                {/* Panel organizatora */}
                {isOrganizer && (
                    <Box sx={{ mt: 2, p: 2, borderRadius: '12px', bgcolor: 'rgba(20, 184, 166, 0.07)', border: '1px solid rgba(20, 184, 166, 0.3)' }}>
                        <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                            Panel organizatora
                        </Typography>
                        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ alignItems: 'center', mb: 1.5 }}>
                            {!state.rollCall ? (
                                <Button
                                    variant="outlined"
                                    onClick={startRollCall}
                                    startIcon={<PersonPinCircleOutlinedIcon />}
                                    sx={{ fontWeight: 700, textTransform: 'none' }}
                                >
                                    Uruchom pobyt (check-in)
                                </Button>
                            ) : (
                                <Chip
                                    icon={<PersonPinCircleOutlinedIcon />}
                                    label={`Kod obecności: ${state.checkInCode}`}
                                    sx={{ fontWeight: 800, bgcolor: '#0F172A', color: '#fff' }}
                                />
                            )}
                        </Stack>

                        {/* Raport końcowy z fotografiami */}
                        <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                            Zakończ inicjatywę i dodaj raport fotograficzny
                        </Typography>
                        <Stack spacing={1.5}>
                            <TextField
                                label="Opis raportu — jak poszła akcja"
                                value={reportForm.description}
                                onChange={(e) => setReportForm((f) => ({ ...f, description: e.target.value }))}
                                multiline
                                minRows={2}
                                fullWidth
                            />
                            <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
                                <Button
                                    variant="outlined"
                                    component="label"
                                    startIcon={<CameraAltOutlinedIcon />}
                                    sx={{ fontWeight: 700, textTransform: 'none' }}
                                >
                                    Dodaj zdjęcia „STAŁO SIĘ” ({reportForm.files.length})
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        hidden
                                        onChange={(e) => setReportForm((f) => ({ ...f, files: Array.from(e.target.files ?? []) }))}
                                    />
                                </Button>
                                <Button
                                    variant="contained"
                                    color="success"
                                    onClick={finishInitiative}
                                    disabled={reportBusy}
                                    startIcon={reportBusy ? <CircularProgress size={16} color="inherit" /> : <CheckCircleOutlineIcon />}
                                    sx={{ fontWeight: 800, textTransform: 'none' }}
                                >
                                    Zakończ i opublikuj raport
                                </Button>
                            </Stack>
                            {reportPreviews.length > 0 && (
                                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                                    {reportPreviews.map((p, i) => (
                                        <Box
                                            key={i}
                                            component="img"
                                            src={p.url}
                                            alt={`raport ${i + 1}`}
                                            sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}
                                        />
                                    ))}
                                </Stack>
                            )}
                        </Stack>
                    </Box>
                )}

                {error && <Alert severity="warning" sx={{ mt: 2 }}>{error}</Alert>}
            </Paper>
        );
    }

    // ---------- ETAP 6: COMPLETED (BYŁO / STAŁO SIĘ) ----------
    if (state.stage === STAGES.COMPLETED) {
        const beforeUrl = complaint?.firstAttachmentId
            ? `/api/complaints/attachments/${complaint.firstAttachmentId}/download`
            : null;
        const afterUrl = state.report?.photoUrls?.[0] || null;
        return (
            <Paper sx={{ ...paperSx, borderColor: 'rgba(46, 125, 50, 0.45)' }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
                    <SectionIcon icon={CheckCircleOutlineIcon} color="#2E7D32" />
                    <Typography variant="subtitle1" fontWeight={700}>
                        Zakończono: Rozwiązane (inicjatywa mieszkańców)
                    </Typography>
                    <Chip label={`+${POINTS_RULES.ORGANIZE_SUCCESS.amount} pkt`} sx={{ fontWeight: 800, bgcolor: 'rgba(46, 125, 50, 0.12)', color: '#2E7D32' }} />
                </Stack>
                {state.report?.description && (
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
                        {state.report.description}
                    </Typography>
                )}
                {beforeUrl && afterUrl && (
                    <BeforeAfterSlider before={beforeUrl} after={afterUrl} alt="Efekt inicjatywy" />
                )}
                {/* Urząd/admin: weryfikacja raportu → zgłoszenie ROZWIĄZANE (WF-67) */}
                {office && complaint?.status !== 'RESOLVED' && (
                    <Button
                        variant="contained"
                        color="success"
                        onClick={verifyReportAndResolve}
                        disabled={verifying}
                        startIcon={<CheckCircleOutlineIcon />}
                        sx={{ mt: 2, fontWeight: 800, textTransform: 'none', px: 3, borderRadius: '12px' }}
                    >
                        {verifying ? 'Weryfikuję…' : 'Zweryfikuj raport i oznacz problem jako ROZWIĄZANY'}
                    </Button>
                )}
                {beforeUrl && !afterUrl && (
                    <Box sx={{ position: 'relative' }}>
                        <img
                            src={beforeUrl}
                            alt="Stan przed inicjatywą"
                            style={{ width: '100%', borderRadius: 16, display: 'block', filter: 'grayscale(0.4)' }}
                        />
                        <Box sx={{ position: 'absolute', top: 10, left: 10, bgcolor: 'var(--navy-deep)', color: '#fff', px: 1.5, py: 0.75, borderRadius: 999, fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.12em' }}>
                            BYŁO
                        </Box>
                    </Box>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: 'block' }}>
                    Przeciągnij suwak: „BYŁO” — zdjęcie ze zgłoszenia problemu, „STAŁO SIĘ” — raport końcowy.
                </Typography>
            </Paper>
        );
    }

    // ---------- REJECTED ----------
    if (state.stage === STAGES.REJECTED) {
        return (
            <Paper sx={{ ...paperSx, borderColor: 'rgba(229, 57, 53, 0.4)' }}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <SectionIcon icon={CancelOutlinedIcon} color="#E53935" />
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" fontWeight={700}>
                            Inicjatywa odrzucona
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {state.rejectedReason || 'Propozycja nie zyskała wystarczającego poparcia.'}
                        </Typography>
                        {!office && (
                            <Button onClick={resetLifecycle} sx={{ mt: 1.5, fontWeight: 700, textTransform: 'none' }}>
                                Zaproponuj ponownie
                            </Button>
                        )}
                    </Box>
                </Stack>
            </Paper>
        );
    }

    return null;
};

export default InitiativeLifecyclePanel;
