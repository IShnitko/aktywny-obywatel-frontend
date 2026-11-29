// WiecejPage.jsx — „Więcej opcji” (zakładka mobilna): pełna nawigacja konta,
// każdy element prowadzi do osobnej, działającej strony portalu.
import { Box, Typography, Container, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, Paper, Button } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import SettingsIcon from '@mui/icons-material/Settings';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import InfoIcon from '@mui/icons-material/Info';
import HelpIcon from '@mui/icons-material/Help';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import RedeemOutlinedIcon from '@mui/icons-material/RedeemOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const WiecejPage = () => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success(t('nav.menuAccount.logout'));
    navigate('/');
  };

  if (!user) {
    return (
      <Container sx={{ py: 8 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px' }}>
          <Typography variant="h5" align="center">
            {t('bottomNav.more')}
          </Typography>
          <Typography variant="body2" align="center" sx={{ mt: 2, color: 'text.secondary' }}>
            {t('pages.myReports.loginRequired')}
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/logowanie')}
            sx={{ mt: 3, bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
          >
            {t('common.signIn')}
          </Button>
        </Paper>
      </Container>
    );
  }

  const ITEMS = [
    { label: t('nav.menuAccount.settings'), to: '/ustawienia', icon: <SettingsIcon /> },
    { label: t('nav.menuAccount.myReports'), to: '/moje-zgloszenia', icon: <DashboardIcon /> },
    { label: t('nav.menuAccount.myInitiatives'), to: '/moje-inicjatywy', icon: <GroupsOutlinedIcon /> },
    { label: t('nav.pointsAndRewards'), to: '/nagrody', icon: <RedeemOutlinedIcon /> },
    { label: t('nav.menuAccount.myData'), to: '/profil', icon: <PersonIcon /> },
    { label: t('nav.menuAccount.about'), to: '/o-aplikacji', icon: <InfoIcon /> },
    { label: t('nav.menuAccount.help'), to: '/wsparcie', icon: <HelpIcon /> },
    { label: t('footer.links.faq'), to: '/faq', icon: <HelpIcon /> },
  ];

  return (
    <Container sx={{ py: 4 }} maxWidth="md">
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 800 }}>
        {t('bottomNav.more')}
      </Typography>
      <Paper sx={{ borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.06)', overflow: 'hidden' }}>
        <List disablePadding>
          {ITEMS.map((item) => (
            <ListItem key={item.to + item.label} disablePadding>
              <ListItemButton onClick={() => navigate(item.to)} sx={{ py: 1.5 }}>
                <ListItemIcon sx={{ color: 'var(--text-navy)' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
              </ListItemButton>
            </ListItem>
          ))}
          <Divider />
          <ListItem disablePadding>
            <ListItemButton onClick={handleLogout} sx={{ py: 1.5 }}>
              <ListItemIcon sx={{ color: '#EF4444' }}><LogoutIcon /></ListItemIcon>
              <ListItemText primary={t('nav.menuAccount.logout')} primaryTypographyProps={{ fontWeight: 600 }} />
            </ListItemButton>
          </ListItem>
        </List>
      </Paper>
    </Container>
  );
};

export default WiecejPage;
