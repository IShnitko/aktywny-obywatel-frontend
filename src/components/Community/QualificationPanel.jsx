// QualificationPanel.jsx — informacyjny widżet głosowania mieszkańców
// (WF-39, WF-36, WF-37): terminy, przyciski Tak/Nie/Bez zdania, pasek postępu
// z procentami oraz wyróżnienie własnego głosu użytkownika.
// Renderowany dla każdej otwartej zgłoszenia — gdy konsultacja nie istnieje,
// pokazuje stan „do uruchomienia” z przyciskiem startu (nigdy nie znika
// nad tekstem „w głosowaniu powyżej”).
import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Chip, Divider, Paper, Stack, Typography, CircularProgress, LinearProgress,
} from '@mui/material';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import { communityService } from '../../services/communityService';
import { useAuth } from '../../context/AuthContext';

const RESULT_LABELS = {
  PENDING: 'Głosowanie trwa',
  APPROVED: 'Zakwalifikowano do samoorganizacji',
  AWAITING_MODERATOR: 'Oczekuje na akceptację moderatora',
  REJECTED: 'Odrzucono – rozwiąże je instytucja',
  CANCELLED: 'Konsultacja anulowana',
};

const STATUS_LABELS = {
  OPEN: 'Konsultacja mieszkańców trwa',
  WAITING_POLICY: 'Czeka na decyzję moderatora o poziomie',
  CLOSED: 'Konsultacja zakończona',
  CANCELLED: 'Konsultacja anulowana',
};

const VOTE_OPTIONS = [
  {
    key: 'POSSIBLE_BY_RESIDENTS',
    icon: <ThumbUpAltOutlinedIcon sx={{ fontSize: 20 }} />,
    emoji: '',
    label: 'Tak — Mieszkańcy poradzą sobie sami',
    color: '#059669',
  },
  {
    key: 'NEEDS_INSTITUTION',
    icon: <AccountBalanceOutlinedIcon sx={{ fontSize: 20 }} />,
    emoji: '',
    label: 'Nie — Wymaga interwencji instytucji',
    color: '#D97706',
  },
  {
    key: 'NO_OPINION',
    icon: <HelpOutlineOutlinedIcon sx={{ fontSize: 20 }} />,
    emoji: '',
    label: 'Bez zdania',
    color: '#64748B',
  },
];

// Klucz przechowujący własny głos użytkownika (backend nie zwraca „mój głos”)
const myVoteKey = (complaintId) => `ao_my_vote_${complaintId}`;

// Statusy końcowe — dla nich nie pokazujemy już głosowania (jeśli brak konsultacji)
const FINAL_STATUSES = ['RESOLVED', 'ARCHIVED'];

// Syntetyczny stan „głosowanie jeszcze nie wystartowało” — 0 głosów,
// ale blok widoczny i gotowy do uruchomienia (nigdy nie zdwieszka „w głosowaniu powyżej”)
const NOT_STARTED = {
  level: 'BRAK_KONSULTACJI',
  consultationStatus: 'NOT_STARTED',
  result: 'PENDING',
  votes: { possible: 0, needsInstitution: 0, noOpinion: 0 },
};

const formatDeadline = (iso) => {
  const date = new Date(iso);
  return `${date.toLocaleDateString('pl-PL')}, godz. ${date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`;
};

const daysLeftLabel = (iso) => {
  const diff = new Date(iso) - new Date();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) {
    const hours = Math.max(1, Math.floor(diff / 3600000));
    return `Pozostało ${hours} godz.`;
  }
  return `Pozostało ${days} ${days === 1 ? 'dzień' : 'dni'}`;
};

export default function QualificationPanel({ complaintId, complaintStatus, onQualified }) {
  const { user } = useAuth();
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(null); // aktualnie kliknięta opcja
  const [starting, setStarting] = useState(false);
  const [myVote, setMyVote] = useState(() => sessionStorage.getItem(myVoteKey(complaintId)));
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  const load = async () => {
    try {
      const data = await communityService.getAssessment(complaintId);
      if (!mountedRef.current) return;
      setAssessment(data);
      if (data?.result === 'APPROVED' && onQualified) onQualified(true);
    } catch (err) {
      if (mountedRef.current) setError('Nie udało się pobrać stanu kwalifikacji');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => { load(); }, [complaintId]);

  const vote = async (option) => {
    setVoting(option);
    setError(null);
    try {
      await communityService.vote(complaintId, option);
      sessionStorage.setItem(myVoteKey(complaintId), option);
      setMyVote(option);
      await load();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się zapisać głosu');
    } finally {
      setVoting(null);
    }
  };

  // Ręczne uruchomienie głosowania — także dla kategorii wykluczonych (WF-35)
  const startVoting = async () => {
    setStarting(true);
    setError(null);
    try {
      await communityService.startConsultation(complaintId);
      sessionStorage.removeItem(myVoteKey(complaintId));
      setMyVote(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się uruchomić głosowania');
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <CircularProgress size={24} sx={{ m: 2 }} />;

  const complaintResolved = FINAL_STATUSES.includes(complaintStatus);
  const hasConsultation = assessment && assessment.level !== 'BRAK_KONSULTACJI' && assessment.consultationStatus;

  // Blok głosowania widoczny dla KAŻDEJ otwartej zgłoszenia — nawet gdy
  // konsultacja jeszcze nie istnieje (wtedy pokazujemy stan „do uruchomienia”).
  if (!hasConsultation && complaintResolved) return null;
  if (!assessment && complaintResolved) return null;

  // Brak danych z API + zgłoszenie otwarte → syntetyczny stan do uruchomienia
  const effective = hasConsultation ? assessment : NOT_STARTED;
  const open = effective.consultationStatus === 'OPEN';
  const votes = effective.votes ?? { possible: 0, needsInstitution: 0, noOpinion: 0 };
  const totalVotes = (votes.possible || 0) + (votes.needsInstitution || 0) + (votes.noOpinion || 0);

  const counts = {
    POSSIBLE_BY_RESIDENTS: votes.possible || 0,
    NEEDS_INSTITUTION: votes.needsInstitution || 0,
    NO_OPINION: votes.noOpinion || 0,
  };

  const pct = (count) => (totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0);

  return (
    <Paper sx={{
      p: 2.5, mb: 2,
      border: '1px solid rgba(20, 184, 166, 0.25)',
      borderRadius: 'var(--radius-card)',
      boxShadow: 'var(--shadow-card)',
    }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75, flexWrap: 'wrap', gap: 1 }}>
        <HowToVoteIcon fontSize="small" sx={{ color: 'var(--accent-turquoise-hover)' }} />
        <Typography variant="subtitle1" fontWeight={700}>
          Kwalifikacja problemu — głosowanie mieszkańców
        </Typography>
        {effective.blockedByObjection && (
          <Chip size="small" color="error" label="Sprzeciw instytucji" sx={{ fontWeight: 700 }} />
        )}
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
        <Typography variant="body2" color="text.secondary">
          {hasConsultation
            ? (STATUS_LABELS[effective.consultationStatus] ?? '—')
            : 'Głosowanie jeszcze się nie rozpoczęło — uruchom je i złóż swój głos.'}
        </Typography>
        {open && effective.closesAt && (
          // Wyraźny bageż z terminem i odliczaniem
          <Chip
            size="small"
            icon={<ScheduleOutlinedIcon sx={{ fontSize: 15 }} />}
            label={` Głosowanie trwa do: ${formatDeadline(effective.closesAt)} (${daysLeftLabel(effective.closesAt)})`}
            sx={{
              bgcolor: 'rgba(245, 158, 11, 0.12)',
              color: '#B45309',
              fontWeight: 700,
              fontSize: '0.74rem',
              height: 28,
              whiteSpace: 'nowrap',
              '& .MuiChip-icon': { color: '#B45309' },
            }}
          />
        )}
        {!open && !user && (
          <Typography variant="caption" color="text.secondary">
            Zaloguj się, aby oddać głos.
          </Typography>
        )}
      </Stack>

      {effective.objectionReason && (
        <Typography variant="body2" color="error.main" sx={{ mt: 0.5 }}>
          Uzasadnienie sprzeciwu: {effective.objectionReason}
        </Typography>
      )}

      {/* Wizualizacja wyników — paski postępu z procentami i liczbą głosów */}
      <Stack spacing={1.25} sx={{ my: 2 }}>
        {VOTE_OPTIONS.map((option) => {
          const count = counts[option.key];
          const percent = pct(count);
          const isMine = myVote === option.key;
          return (
            <Box key={option.key}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box sx={{ fontSize: '0.95rem', lineHeight: 1 }}>{option.emoji}</Box>
                  <Typography variant="body2" sx={{ fontWeight: isMine ? 800 : 500, color: 'var(--text-primary)' }}>
                    {option.label}
                    {isMine && (
                      <Chip size="small" label="Twój głos" sx={{ ml: 1, height: 18, fontSize: '0.6rem', fontWeight: 800, bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)' }} />
                    )}
                  </Typography>
                </Stack>
                <Typography variant="body2" sx={{ fontWeight: 800, color: option.color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                  {percent}% · {count}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={percent}
                sx={{
                  height: 9,
                  borderRadius: 999,
                  bgcolor: 'rgba(15, 23, 42, 0.07)',
                  '& .MuiLinearProgress-bar': { bgcolor: option.color, transition: 'width 0.4s ease' },
                }}
              />
            </Box>
          );
        })}
      </Stack>

      {hasConsultation && effective.result && effective.result !== 'PENDING' && (
        <Chip
          size="small"
          color={effective.result === 'APPROVED' ? 'success' : effective.result === 'AWAITING_MODERATOR' ? 'info' : 'default'}
          label={RESULT_LABELS[effective.result]}
          sx={{ fontWeight: 700, mb: open ? 0 : 1.5 }}
        />
      )}

      <Divider sx={{ my: 1.75 }} />

      {/* Konsultacja jeszcze nie istnieje → przycisk ręcznego uruchomienia głosowania */}
      {!hasConsultation ? (
        <Stack spacing={1}>
          {user ? (
            <Button
              variant="contained"
              startIcon={<HowToVoteIcon />}
              disabled={starting}
              onClick={startVoting}
              sx={{
                bgcolor: 'var(--accent-turquoise)',
                fontWeight: 700,
                textTransform: 'none',
                alignSelf: 'flex-start',
                whiteSpace: 'nowrap',
                '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
              }}
            >
              {starting ? 'Uruchamiam…' : '▶ Uruchom głosowanie mieszkańców'}
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Zaloguj się, aby uruchomić głosowanie i oddać głos.
            </Typography>
          )}
        </Stack>
      ) : user && open && !effective.blockedByObjection ? (
        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
          {VOTE_OPTIONS.map((option) => {
            const selected = myVote === option.key;
            return (
              <Button
                key={option.key}
                size="small"
                variant={selected ? 'contained' : 'outlined'}
                disabled={voting !== null}
                onClick={() => vote(option.key)}
                startIcon={option.icon}
                sx={{
                  borderColor: selected ? option.color : 'rgba(15, 23, 42, 0.18)',
                  bgcolor: selected ? option.color : 'transparent',
                  color: selected ? '#fff' : 'var(--text-primary)',
                  fontWeight: 700,
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  boxShadow: selected ? `0 6px 16px -6px ${option.color}99` : 'none',
                  '&:hover': {
                    bgcolor: selected ? option.color : `${option.color}0F`,
                    borderColor: option.color,
                  },
                }}
              >
                {option.emoji} {option.label}
              </Button>
            );
          })}
          {myVote && (
            <Typography variant="caption" color="text.secondary" sx={{ width: '100%', mt: 0.75 }}>
              Twój głos możesz zmienić do końca głosowania.
            </Typography>
          )}
        </Stack>
      ) : null}

      {error && (
        <Typography variant="body2" color="error" sx={{ mt: 1 }}>
          {error}
        </Typography>
      )}
    </Paper>
  );
}
