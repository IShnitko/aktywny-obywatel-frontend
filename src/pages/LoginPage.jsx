import { useState } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
    Container, Paper, TextField, Button, Typography,
    Box, Alert, InputAdornment, IconButton, Link, Divider,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockOutlined from '@mui/icons-material/LockOutlined';
import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { DEMO_ADMIN } from '../config/demoAdmin';
import CityLogo from '../components/Common/CityLogo';
import toast from 'react-hot-toast';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [demoLoading, setDemoLoading] = useState(false);

    const { login } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();

    // Po zalogowaniu wróć tam skąd przyszedł użytkownik, albo na dashboard
    // Zachowujemy również query string (np. /nowe-zgloszenie?category=roads)
    const from = location.state?.from?.pathname || '/dashboard';
    const fromSearch = location.state?.from?.search || '';
    const prefilledCategory = location.state?.prefilledCategory || null;

    const redirectAfterLogin = (result) => {
        // Jeśli istnieje prefilledCategory z logowania przez chip, przekaż ją do formularza zgłoszenia
        if (prefilledCategory) {
            navigate('/nowe-zgloszenie', {
                state: { prefilledCategory },
                replace: true
            });
        } else if (from === '/nowe-zgloszenie' && fromSearch) {
            // Szybkie zgłoszenie: wracamy z kategorią w query (?category=…)
            navigate({ pathname: from, search: fromSearch }, { replace: true });
        } else if ((from === '/dashboard' && (result?.role === 'admin' || result?.isAdmin)) || result?.role === 'admin' || result?.isAdmin) {
            // Administrator trafia od razu do panelu administracyjnego
            navigate('/admin', { replace: true });
        } else {
            navigate(from, { replace: true });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setError(t('auth.fillAll'));
            return;
        }
        setError('');
        setLoading(true);
        try {
            const result = await login(email, password);
            toast.success(t('auth.success'));
            redirectAfterLogin(result);
        } catch (err) {
            console.log(err);
            const msg = err.response?.data?.error
                || err.response?.data?.message
                || t('auth.invalidCredentials');
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    // Wejście jako Administrator (demo) — jeden klik: wypełnia dane i loguje.
    // Działa także, gdy backend leży lub nie ma seeda admina (sesja lokalna).
    const handleDemoAdmin = async () => {
        setError('');
        setDemoLoading(true);
        try {
            const result = await login(DEMO_ADMIN.email, DEMO_ADMIN.password);
            toast.success(t('auth.success'));
            redirectAfterLogin(result);
        } catch {
            setError(t('auth.invalidCredentials'));
        } finally {
            setDemoLoading(false);
        }
    };

    return (
        <Container maxWidth="sm" sx={{ py: 8 }}>
            <Paper elevation={0} variant="outlined" sx={{ p: { xs: 3, sm: 5 } }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
                    <CityLogo size={56} showText={false} withShadow={false} />
                    <Typography variant="h5" sx={{ mt: 2 }}>{t('auth.loginTitle')}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {t('auth.loginSubtitle')}
                    </Typography>
                </Box>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit} noValidate>
                    <TextField
                        fullWidth
                        label={t('auth.email')}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        margin="normal"
                        autoComplete="email"
                        autoFocus
                        required
                    />
                    <TextField
                        fullWidth
                        label={t('auth.password')}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        margin="normal"
                        autoComplete="current-password"
                        required
                        InputProps={{
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        onClick={() => setShowPassword((v) => !v)}
                                        edge="end"
                                        aria-label={t('auth.showPassword')}
                                    >
                                        {showPassword ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                </InputAdornment>
                            ),
                        }}
                    />

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                        <Link component={RouterLink} to="/reset-hasla" variant="body2">
                            {t('auth.forgot')}
                        </Link>
                    </Box>

                    <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        disabled={loading || demoLoading}
                        sx={{ mt: 3, mb: 2 }}
                    >
                        {loading ? t('auth.loggingIn') : t('auth.loginButton')}
                    </Button>

                    <Divider sx={{ my: 2 }} />

                    {/* Dostęp demo: gwarantowane konto Administratora */}
                    <Box sx={{
                        p: 2, borderRadius: '12px',
                        bgcolor: 'rgba(124, 58, 237, 0.06)',
                        border: '1px dashed rgba(124, 58, 237, 0.35)',
                    }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.08em', color: '#6D28D9' }}>
                            {t('auth.demoTitle').toUpperCase()}
                        </Typography>
                        <Button
                            fullWidth
                            variant="contained"
                            onClick={handleDemoAdmin}
                            disabled={loading || demoLoading}
                            startIcon={<AdminPanelSettingsOutlined />}
                            sx={{
                                mt: 1,
                                bgcolor: '#7C3AED',
                                fontWeight: 800,
                                textTransform: 'none',
                                py: 1.25,
                                '&:hover': { bgcolor: '#6D28D9' },
                            }}
                        >
                            {demoLoading ? t('auth.loggingIn') : t('auth.demoAdminButton')}
                        </Button>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {t('auth.demoAdminHint')}
                        </Typography>
                        <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontFamily: 'monospace', color: '#6D28D9', fontWeight: 700 }}>
                            {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
                        </Typography>
                    </Box>

                    <Box sx={{ textAlign: 'center', mt: 2.5 }}>
                        <Typography variant="body2">
                            {t('auth.noAccount')}{' '}
                            <Link component={RouterLink} to="/rejestracja">
                                {t('common.signUp')}
                            </Link>
                        </Typography>
                    </Box>
                </Box>
            </Paper>
        </Container>
    );
};

export default LoginPage;
