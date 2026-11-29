// ModerationQueuePage.jsx — kolejka moderacyjna (WF-77, WF-78, WF-79)
import { useEffect, useState } from 'react';
import {
  Box, Button, Chip, Container, Divider, Paper, Stack, Typography, CircularProgress, Alert, MenuItem, TextField,
} from '@mui/material';
import { communityService } from '../services/communityService';

export default function ModerationQueuePage() {
  const [queue, setQueue] = useState([]);
  const [log, setLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [note, setNote] = useState('');

  const load = async () => {
    try {
      setQueue(await communityService.getModerationQueue());
      setLog(await communityService.getModerationLog());
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Brak dostępu do kolejki moderacyjnej');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const resolve = async (reportId, actionKind) => {
    try {
      await communityService.resolveReport(reportId, actionKind, note || undefined);
      await load();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się wykonać decyzji');
    }
  };

  if (loading) return <CircularProgress sx={{ m: 4 }} />;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>Moderacja treści</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TextField
        select size="small" fullWidth label="Notatka do decyzji (opcjonalna)"
        value={note} onChange={(e) => setNote(e.target.value)} sx={{ mb: 2 }}
      >
        <MenuItem value="">—</MenuItem>
        <MenuItem value="Fałszywe zgłoszenie">Fałszywe zgłoszenie</MenuItem>
        <MenuItem value="Potwierdzone naruszenie">Potwierdzone naruszenie</MenuItem>
      </TextField>

      <Typography variant="subtitle1" fontWeight={600}>Kolejka zgłoszonych treści (WF-76)</Typography>
      {queue.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Brak zgłoszeń do rozpatrzenia.</Typography>
      ) : (
        queue.map((report) => (
          <Paper key={report.id} sx={{ p: 2, mb: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Chip size="small" label={report.target} color="warning" />
              <Typography variant="body2" sx={{ flexGrow: 1 }}>
                {report.reason ?? '—'}
                {report.messageId && ` · wiadomość #${report.messageId}`}
                {report.initiativeId && ` · inicjatywa #${report.initiativeId}`}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" variant="contained" color="success" onClick={() => resolve(report.id, 'RESTORE')}>
                Przywróć
              </Button>
              <Button size="small" variant="contained" color="warning" onClick={() => resolve(report.id, 'HIDE')}>
                Ukryj
              </Button>
              <Button size="small" variant="contained" color="error" onClick={() => resolve(report.id, 'DELETE')}>
                Usuń
              </Button>
            </Stack>
          </Paper>
        ))
      )}

      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle1" fontWeight={600}>Dziennik działań (WF-79)</Typography>
      <Box component="ul" sx={{ pl: 3, m: 0 }}>
        {log.map((entry) => (
          <Box component="li" key={entry.id} sx={{ mb: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {new Date(entry.performedAt).toLocaleString('pl-PL')} · {entry.action}
              {entry.targetType && ` · ${entry.targetType}#${entry.targetId ?? '—'}`}
              {entry.reason && ` — ${entry.reason}`}
            </Typography>
          </Box>
        ))}
      </Box>
    </Container>
  );
}
