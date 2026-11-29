// InitiativePanel.jsx — inicjatywa mieszkańców (WF-52…WF-69): blok organizatora,
// czytelna karta planu (Co / Gdzie / Kiedy), edycja planu przez organizatora
// i deklaracje uczestników. Bez window.prompt — używamy dialogów MUI.
import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogContent, DialogTitle, Divider, Grid, MenuItem,
  Paper, Stack, TextField, Typography, CircularProgress, Alert, Tooltip, Avatar, InputAdornment,
} from '@mui/material';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import DownloadIcon from '@mui/icons-material/Download';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import ChecklistOutlinedIcon from '@mui/icons-material/ChecklistOutlined';
import { communityService } from '../../services/communityService';
import { useAuth } from '../../context/AuthContext';

const STATE_LABELS = {
  PROPONOWANA: 'Oczekuje na akceptację moderatora',
  ZBIERANIE_UCZESTNIKOW: 'Trwa zbieranie uczestników',
  POTWIERDZONA: 'Potwierdzona – akcja odbędzie się',
  W_TRAKCIE: 'Akcja w trakcie',
  OCZEKUJE_NA_WERYFIKACJE: 'Oczekuje na weryfikację wyniku',
  ZAKONCZONA: 'Zakończona – problem rozwiązany przez mieszkańców',
  ANULOWANA: 'Anulowana',
  ODRZUCONA: 'Odrzucona',
};

const EMPTY_FORM = {
  title: '', description: '', startsAt: '', durationMinutes: 120,
  lat: 51.11, lon: 17.03, meetingPlace: '', minParticipants: 4, maxParticipants: '',
};

const formatStart = (iso) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString('pl-PL', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}, godz. ${d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`;
};

export default function InitiativePanel({ complaintId, qualified }) {
  const { user } = useAuth();
  const [initiatives, setInitiatives] = useState([]);
  const [detail, setDetail] = useState(null);
  const [safetyAccepted, setSafetyAccepted] = useState(true);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ startsAt: '', meetingPlace: '', lat: '', lon: '' });
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ description: '', actualParticipants: 0 });

  const active = useMemo(
    () => initiatives.find((i) => ['PROPONOWANA', 'ZBIERANIE_UCZESTNIKOW', 'POTWIERDZONA', 'W_TRAKCIE', 'OCZEKUJE_NA_WERYFIKACJE'].includes(i.state)),
    [initiatives],
  );

  const load = async () => {
    try {
      setInitiatives(await communityService.getInitiatives(complaintId));
      if (user) {
        setSafetyAccepted(await communityService.getSafetyStatus());
        if (active) {
          setDetail(await communityService.getInitiative(active.id));
        }
        // Czy bieżący użytkownik jest organizatorem tej inicjatywy?
        // (DTO inicjatywy nie zwraca organizerId, „moje inicjatywy” tak)
        try {
          const mine = await communityService.getMyInitiatives();
          setIsOrganizer(Boolean(active && mine.organized?.some((i) => i.id === active.id)));
        } catch {
          setIsOrganizer(false);
        }
      } else {
        setIsOrganizer(false);
      }
      setError(null);
    } catch (err) {
      setError('Nie udało się pobrać inicjatyw');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [complaintId, active?.id]);

  const submit = async () => {
    try {
      await communityService.createInitiative(complaintId, {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        minParticipants: Number(form.minParticipants),
        maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : null,
        lat: Number(form.lat),
        lon: Number(form.lon),
      });
      setDialogOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się utworzyć inicjatywy');
    }
  };

  const declare = async (answer) => {
    try {
      const summary = await communityService.declareParticipation(active.id, answer);
      setDetail((d) => ({ ...d, participation: summary }));
      await load();
    } catch (err) {
      if (err.response?.status === 428) {
        try {
          await communityService.acceptSafetyRules();
          await declare(answer);
        } catch (retryErr) {
          setError('Nie udało się zaakceptować zasad bezpieczeństwa');
        }
      } else {
        setError(err.response?.data?.error ?? 'Nie udało się zapisać deklaracji');
      }
    }
  };

  const action = async (fn) => {
    try {
      await fn();
      await load();
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Operacja nie powiodła się');
    }
  };

  const openEditPlan = () => {
    setEditForm({
      startsAt: active.startsAt ? new Date(active.startsAt).toISOString().slice(0, 16) : '',
      meetingPlace: active.meetingPlace ?? '',
      lat: active.lat ?? '',
      lon: active.lon ?? '',
    });
    setEditOpen(true);
  };

  const submitEditPlan = async () => {
    await action(async () => {
      await communityService.rescheduleInitiative(active.id, {
        startsAt: editForm.startsAt ? new Date(editForm.startsAt).toISOString() : undefined,
        meetingPlace: editForm.meetingPlace,
        lat: editForm.lat === '' ? undefined : Number(editForm.lat),
        lon: editForm.lon === '' ? undefined : Number(editForm.lon),
      });
    });
    setEditOpen(false);
  };

  if (loading) return <CircularProgress size={24} sx={{ m: 2 }} />;

  return (
    <Paper sx={{
      p: 2.5, mb: 2,
      borderRadius: 'var(--radius-card)',
      border: '1px solid rgba(124, 58, 237, 0.18)',
      boxShadow: 'var(--shadow-card)',
    }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 1 }}>
        <GroupAddIcon fontSize="small" sx={{ color: '#7C3AED' }} />
        <Typography component="h2" variant="subtitle1" fontWeight={700}>Inicjatywa mieszkańców</Typography>
        {active && <Chip size="small" label={STATE_LABELS[active.state] ?? active.state} sx={{ bgcolor: 'rgba(124, 58, 237, 0.1)', color: '#6D28D9', fontWeight: 700 }} />}
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}

      {!active && !qualified && (
        <Typography variant="body2" color="text.secondary">
          Inicjatywa będzie możliwa, gdy mieszkańcy zakwalifikują problem do samodzielnego rozwiązania w głosowaniu powyżej.
        </Typography>
      )}

      {!active && qualified && user && (
        <Stack spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            Mieszkańcy zdecydowali, że poradzą sobie sami. Zostań organizatorem — ustal plan akcji i zbierz sąsiadów.
          </Typography>
          <Button variant="contained" startIcon={<GroupAddIcon />} onClick={() => setDialogOpen(true)}
            sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, alignSelf: 'flex-start', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}>
            Zostań organizatorem
          </Button>
        </Stack>
      )}
      {!active && qualified && !user && (
        <Typography variant="body2" color="text.secondary">
          Zaloguj się, aby zostać organizatorem wspólnej akcji.
        </Typography>
      )}

      {active && (
        <>
          {/* ---------- Organizator aktywności ---------- */}
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
            <Avatar sx={{ width: 42, height: 42, bgcolor: 'var(--accent-turquoise)', fontWeight: 800 }}>
              {active.organizerName?.[0]?.toUpperCase() || 'O'}
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                <Typography sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                  {active.organizerName || 'Organizator'}
                </Typography>
                <Chip
                  size="small"
                  icon={<StarRoundedIcon sx={{ fontSize: 14 }} />}
                  label=" Organizator aktywności"
                  sx={{
                    bgcolor: 'rgba(245, 158, 11, 0.15)',
                    color: '#B45309',
                    fontWeight: 800,
                    height: 24,
                    whiteSpace: 'nowrap',
                    '& .MuiChip-icon': { color: '#B45309' },
                  }}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {detail?.participation ? `${detail.participation.yes ?? 0} „biorę udział”` : 'Zbiera uczestników'}
              </Typography>
            </Box>
            {isOrganizer && ['ZBIERANIE_UCZESTNIKOW', 'POTWIERDZONA'].includes(active.state) && (
              <Button
                size="small"
                startIcon={<EditOutlinedIcon />}
                onClick={openEditPlan}
                sx={{ ml: 'auto', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
              >
                Edytuj plan akcji
              </Button>
            )}
          </Stack>

          {/* ---------- Karta planu: Co / Gdzie / Kiedy ---------- */}
          <Box sx={{
            bgcolor: 'linear-gradient(135deg, rgba(20,184,166,0.08), rgba(124,58,237,0.06))',
            bgcolor: 'rgba(20, 184, 166, 0.06)',
            borderRadius: 'var(--radius-card)',
            border: '1px dashed rgba(20, 184, 166, 0.45)',
            p: 2,
            mb: 1.5,
          }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.25 }}>
              <ChecklistOutlinedIcon sx={{ fontSize: 18, color: 'var(--accent-turquoise-hover)' }} />
              <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.06em', color: 'var(--text-navy)' }}>
                PLAN AKCJI OD ORGANIZATORA
              </Typography>
            </Stack>
            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <ChecklistOutlinedIcon sx={{ fontSize: 17, color: 'var(--accent-turquoise-hover)', mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--text-navy)', letterSpacing: '0.04em' }}>
                      CO PLANUJEMY ZROBIĆ
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                      {active.title}
                      {active.description ? ` — ${active.description}` : ''}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <PlaceOutlinedIcon sx={{ fontSize: 17, color: 'var(--accent-turquoise-hover)', mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--text-navy)', letterSpacing: '0.04em' }}>
                      GDZIE SIĘ SPOTYKAMY
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-primary)' }}>
                      {active.meetingPlace || 'Miejsce zostanie podane'}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <ScheduleOutlinedIcon sx={{ fontSize: 17, color: 'var(--accent-turquoise-hover)', mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--text-navy)', letterSpacing: '0.04em' }}>
                      KIEDY (TERMIN AKCJI)
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-primary)' }}>
                      {active.startsAt ? formatStart(active.startsAt) : 'Termin zostanie ustalony'}
                      {active.durationMinutes ? ` (~${active.durationMinutes} min)` : ''}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            </Grid>
            <Divider sx={{ my: 1.25 }} />
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              <strong>Uczestnicy:</strong> {detail?.participation?.yes ?? 0} „biorę udział”
              {active.maxParticipants ? ` z limitu ${active.maxParticipants}` : ''}
              {`, minimum ${active.minParticipants}`}
            </Typography>
          </Box>

          {user && ['ZBIERANIE_UCZESTNIKOW', 'POTWIERDZONA'].includes(active.state) && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
              <Button size="small" variant="contained" color="success" onClick={() => declare('YES')}>Biorę udział</Button>
              <Button size="small" variant="outlined" onClick={() => declare('MAYBE')}>Być może</Button>
              <Button size="small" variant="text" onClick={() => declare('NO')}>Nie biorę udziału</Button>
              {!safetyAccepted && (
                <Tooltip title="Wymagana akceptacja zasad bezpieczeństwa (WF-55)">
                  <Chip size="small" color="warning" label="Zaakceptuj zasady przy pierwszej deklaracji" />
                </Tooltip>
              )}
            </Stack>
          )}

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Tooltip title="Eksport do kalendarza (WF-64)">
              <Button
                size="small" startIcon={<DownloadIcon />}
                href={communityService.calendarUrl(active.id)}
                sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
              >
                Kalendarz .ics
              </Button>
            </Tooltip>
            {isOrganizer && active.state === 'POTWIERDZONA' && (
              <Button size="small" variant="contained" startIcon={<EventAvailableIcon />}
                onClick={() => action(() => communityService.startInitiative(active.id))}>
                Rozpocznij akcję
              </Button>
            )}
            {isOrganizer && active.state === 'W_TRAKCIE' && (
              <Button size="small" variant="contained" color="success"
                onClick={() => setReportOpen(true)}>
                Zakończ z raportem
              </Button>
            )}
            {(detail?.participation?.yes > 0) && active.state === 'OCZEKUJE_NA_WERYFIKACJE' && (
              <>
                <Button size="small" variant="contained" color="success"
                  onClick={() => action(() => communityService.verifyReport(active.id, true))}>
                  Potwierdzam wykonanie
                </Button>
                <Button size="small" color="warning"
                  onClick={() => action(() => communityService.verifyReport(active.id, false))}>
                  Kwestionuję wynik
                </Button>
              </>
            )}
            {user && !['ZAKONCZONA', 'ANULOWANA', 'ODRZUCONA'].includes(active.state) && (
              <Button size="small" color="error" onClick={() => setCancelOpen(true)}>
                Anuluj inicjatywę
              </Button>
            )}
          </Stack>
        </>
      )}

      {/* ---------- Dialog: nowa inicjatywa (Zostań organizatorem) ---------- */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 800 }}>Zostań organizatorem — nowa inicjatywa (WF-52)</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Co planujemy zrobić — tytuł akcji" size="small" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <TextField label="Co planujemy zrobić — szczegóły (inwentarz, podział zadań)" size="small" multiline minRows={2} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <TextField label="Kiedy — termin rozpoczęcia (min. 24 h, max 60 dni)" type="datetime-local" size="small"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              InputLabelProps={{ shrink: true }} />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField label="Czas trwania (min)" type="number" size="small" fullWidth
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Gdzie — miejsce zbiórki" size="small" fullWidth value={form.meetingPlace}
                  onChange={(e) => setForm({ ...form, meetingPlace: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Szerokość geogr." type="number" size="small" fullWidth value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Długość geogr." type="number" size="small" fullWidth value={form.lon}
                  onChange={(e) => setForm({ ...form, lon: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Minimum uczestników" type="number" size="small" fullWidth value={form.minParticipants}
                  onChange={(e) => setForm({ ...form, minParticipants: e.target.value })} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Limit (opcjonalnie)" type="number" size="small" fullWidth value={form.maxParticipants}
                  onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })} />
              </Grid>
            </Grid>
            <Button variant="contained" onClick={submit} sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}>
              Utwórz inicjatywę
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* ---------- Dialog: edycja planu (termin / miejsce) ---------- */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Edytuj plan akcji</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Kiedy (termin akcji)" type="datetime-local" size="small" value={editForm.startsAt}
              onChange={(e) => setEditForm((f) => ({ ...f, startsAt: e.target.value }))}
              InputLabelProps={{ shrink: true }} fullWidth />
            <TextField label="Gdzie (miejsce zbiórki)" size="small" value={editForm.meetingPlace}
              onChange={(e) => setEditForm((f) => ({ ...f, meetingPlace: e.target.value }))} fullWidth />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField label="Szerokość" type="number" size="small" fullWidth value={editForm.lat}
                  onChange={(e) => setEditForm((f) => ({ ...f, lat: e.target.value }))} />
              </Grid>
              <Grid item xs={6}>
                <TextField label="Długość" type="number" size="small" fullWidth value={editForm.lon}
                  onChange={(e) => setEditForm((f) => ({ ...f, lon: e.target.value }))} />
              </Grid>
            </Grid>
            <Button variant="contained" onClick={submitEditPlan} sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}>
              Zapisz plan
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* ---------- Dialog: raport końcowy ---------- */}
      <Dialog open={reportOpen} onClose={() => setReportOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Raport z akcji</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Opis wykonanych prac" size="small" multiline minRows={3} value={reportForm.description}
              onChange={(e) => setReportForm((f) => ({ ...f, description: e.target.value }))} fullWidth />
            <TextField label="Liczba faktycznych uczestników" type="number" size="small"
              value={reportForm.actualParticipants}
              onChange={(e) => setReportForm((f) => ({ ...f, actualParticipants: e.target.value }))} fullWidth />
            <Button
              variant="contained"
              color="success"
              disabled={!reportForm.description.trim()}
              onClick={async () => {
                await action(() => communityService.submitReport(active.id, {
                  description: reportForm.description,
                  actualParticipants: Number(reportForm.actualParticipants) || 0,
                  photoKeys: ['photo-after-1'], // zdjęcia „po” wg WF-66
                }));
                setReportOpen(false);
              }}
              sx={{ fontWeight: 700 }}
            >
              Wyślij raport
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* ---------- Dialog: anulowanie z powodem ---------- */}
      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Anulować inicjatywę?</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus fullWidth size="small" multiline minRows={2}
            label="Powód anulowania"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            sx={{ mt: 1 }}
          />
          <Button
            variant="contained" color="error" fullWidth
            disabled={!cancelReason.trim()}
            onClick={async () => {
              await action(() => communityService.cancelInitiative(active.id, cancelReason));
              setCancelOpen(false);
              setCancelReason('');
            }}
            sx={{ mt: 2, fontWeight: 700 }}
          >
            Anuluj inicjatywę
          </Button>
        </DialogContent>
      </Dialog>
    </Paper>
  );
}
