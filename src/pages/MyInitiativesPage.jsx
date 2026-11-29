// MyInitiativesPage.jsx — „Moje inicjatywy” (WF-74)
import { useEffect, useState } from 'react';
import {
  Box, Chip, Container, Grid, List, ListItem, ListItemText, Paper, Typography, CircularProgress,
} from '@mui/material';
import { communityService } from '../services/communityService';

const STATE_COLORS = {
  PROPONOWANA: 'default',
  ZBIERANIE_UCZESTNIKOW: 'info',
  POTWIERDZONA: 'success',
  W_TRAKCIE: 'success',
  OCZEKUJE_NA_WERYFIKACJE: 'warning',
  ZAKONCZONA: 'success',
  ANULOWANA: 'error',
  ODRZUCONA: 'error',
};

function InitiativeList({ title, items }) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>{title}</Typography>
      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">Brak inicjatyw.</Typography>
      ) : (
        <List dense>
          {items.map((i) => (
            <ListItem key={i.id} divider>
              <ListItemText
                primary={
                  <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {i.title}
                    <Chip size="small" color={STATE_COLORS[i.state] ?? 'default'} label={i.state} variant="outlined" />
                  </Box>
                }
                secondary={
                  <>
                    {`Zgłoszenie #${i.complaintId} · ${new Date(i.startsAt).toLocaleString('pl-PL')}`}
                    {i.meetingPlace ? ` · ${i.meetingPlace}` : ''}
                  </>
                }
              />
            </ListItem>
          ))}
        </List>
      )}
    </Paper>
  );
}

export default function MyInitiativesPage() {
  const [mine, setMine] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    communityService.getMyInitiatives()
      .then(setMine)
      .catch(() => setMine({ organized: [], participated: [] }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>Moje inicjatywy</Typography>
      {loading ? <CircularProgress /> : (
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <InitiativeList title="Organizuję" items={mine?.organized ?? []} />
          </Grid>
          <Grid item xs={12} md={6}>
            <InitiativeList title="Biorę udział" items={mine?.participated ?? []} />
          </Grid>
        </Grid>
      )}
    </Container>
  );
}
