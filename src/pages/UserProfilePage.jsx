import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gamificationService } from '../services/gamificationService';
import {
  Container,
  Box,
  Typography,
  Paper,
  Stack,
  Divider,
  Button,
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
    </Container>
  );
};

export default UserProfilePage;