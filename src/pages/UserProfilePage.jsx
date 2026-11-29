import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gamificationService } from '../services/gamificationService';
import { meService } from '../services/meService';
import toast from 'react-hot-toast';
import {
  Container,
  Box,
  Typography,
  Paper,
  Stack,
  Divider,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';

// Widżet punktów gamifikacji — saldo + miejsce w rankingu (rozdział 6 pracy)
const PointsWidget = () => {
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    let mounted = true;
    gamificationService.getBalance()
      .then((data) => { if (mounted) setBalance(data); })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  if (!balance) return null;
  return (
    <Paper
      component={RouterLink}
      to="/nagrody"
      sx={{
        p: 2.5,
        borderRadius: '16px',
        background: 'linear-gradient(135deg, #134E4A 0%, #0D9488 100%)',
        color: '#fff',
        textDecoration: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 'var(--shadow-card-hover)' },
        transition: 'all 0.15s ease',
      }}
    >
      <Box>
        <Typography variant="caption" sx={{ opacity: 0.85, letterSpacing: '0.08em' }}>
          PUNKTY AKTYWNEGO OBYWATELA
        </Typography>
        <Typography sx={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1.15 }}>
           {balance.balance} pkt
        </Typography>
        <Typography variant="caption" sx={{ opacity: 0.85 }}>
          Ranking: #{balance.rank} z {balance.usersWithPoints} mieszkańców
        </Typography>
      </Box>
      <Button size="small" variant="contained" sx={{ bgcolor: 'rgba(255,255,255,0.18)', fontWeight: 700, '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' } }}>
        Nagrody →
      </Button>
    </Paper>
  );
};

// Dane i zgody (RODO, Faza 4): eksport danych (art. 20) + wersjonowane zgody (art. 7)
const ConsentTypeLabel = {
  TERMS_OF_SERVICE: 'Regulamin portalu',
  PRIVACY_POLICY: 'Polityka prywatności',
  SAFETY_RULES: 'Zasady bezpieczeństwa i dobrowolności udziału',
};

const DataRightsSection = () => {
  const [consents, setConsents] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let mounted = true;
    meService.consents()
      .then((data) => { if (mounted) setConsents(data); })
      .catch(() => { if (mounted) setConsents([]); });
    return () => { mounted = false; };
  }, []);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await meService.downloadDataExport();
      toast.success('Kopia danych została pobrana (plik JSON).');
    } catch {
      toast.error('Nie udało się pobrać kopii danych. Spróbuj ponownie.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mt: 3 }} component="section" aria-label="Twoje dane i zgody (RODO)">
      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={500}>
          Twoje dane i zgody (RODO)
        </Typography>
        <Divider sx={{ my: 1 }} />
        <Typography variant="body2" color="text.secondary">
          Na podstawie art. 20 RODO możesz pobrać kopię swoich danych w formacie JSON
          (profil, zgłoszenia, dyskusje, udział w inicjatywach, punkty, wymiany nagród i zgody).
        </Typography>
        <Box>
          <Button
            variant="outlined"
            onClick={handleDownload}
            disabled={downloading}
            sx={{ fontWeight: 800, textTransform: 'none', borderRadius: '12px' }}
          >
            {downloading ? 'Przygotowuję plik…' : 'Pobierz kopię moich danych (JSON)'}
          </Button>
        </Box>

        <Typography variant="h6" component="h3" fontWeight={600} sx={{ mt: 2 }}>
          Zgody z datą i wersją dokumentu
        </Typography>
        {consents === null ? (
          <Typography variant="body2" color="text.secondary">Ładowanie zgód…</Typography>
        ) : consents.length === 0 ? (
          <Typography variant="body2" color="text.secondary">Brak zapisanych zgód.</Typography>
        ) : (
          <List dense disablePadding>
            {consents.map((consent, index) => (
              <ListItem key={`${consent.type}-${consent.documentVersion}-${index}`} disablePadding
                sx={{ py: 0.5 }}>
                <ListItemText
                  primary={ConsentTypeLabel[consent.type] || consent.type}
                  secondary={
                    `Wersja dokumentu: ${consent.documentVersion} · data akceptacji: ${
                      consent.acceptedAt ? new Date(consent.acceptedAt).toLocaleString('pl-PL') : '—'
                    }`
                  }
                />
                <Chip size="small" label={consent.type} sx={{ fontWeight: 700, fontSize: '0.65rem' }} />
              </ListItem>
            ))}
          </List>
        )}
      </Stack>
    </Paper>
  );
};

const UserProfilePage = () => {
  const { user, loading } = useAuth();

  // Debug: log user object to see its shape
  console.log('User object in UserProfilePage:', user);

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <Typography variant="body2">Ładowanie...</Typography>
        </Box>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <Typography variant="body2">Nie jesteś zalogowany.</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={600} gutterBottom>
        Moje konto
      </Typography>
      <Box sx={{ mb: 3 }}>
        <PointsWidget />
      </Box>
      <Paper sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Typography variant="h5" fontWeight={500}>
            Dane osobowe
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={2}>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Imię:
              </Typography>
              <Typography variant="body2">
                {user.firstName || '-'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Nazwisko:
              </Typography>
              <Typography variant="body2">
                {user.lastName || '-'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Adres e-mail:
              </Typography>
              <Typography variant="body2">
                {user.email || '-'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={500}>
                Numer telefonu:
              </Typography>
              <Typography variant="body2">
                {user.phone || user.phoneNumber || '-'}
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Paper>
      <DataRightsSection />
    </Container>
  );
};

export default UserProfilePage;