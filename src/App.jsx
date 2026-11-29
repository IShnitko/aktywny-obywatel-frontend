import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { ThemeProvider, CssBaseline, CircularProgress, Box, Typography, Button, keyframes } from '@mui/material';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';

// Optymalizacja: ciężkie strony (Leaflet, wykresy, panel admina) ładowane leniwie —
// początkowy bundle aplikacji jest mniejszy, mapa nie blokuje pierwszego renderu.
const PublicMapPage = lazy(() => import('./pages/PublicMapPage'));
const ReportDetailPage = lazy(() => import('./pages/ReportDetailPage'));
const NewReportPage = lazy(() => import('./pages/NewReportPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const StrefaUrzdnikaPage = lazy(() => import('./pages/StrefaUrzdnikaPage'));
import VerificationPage from './pages/VerificationPage';
import UserProfilePage from './pages/UserProfilePage';
import theme from './theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/pl';
import 'dayjs/locale/en';
import 'dayjs/locale/ru';

// Красивый календарь MUI X для всей формы — локаль следует за языком портала
const PortalLocalizationProvider = ({ children }) => {
    const { lang } = useLanguage();
    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={lang}>
            {children}
        </LocalizationProvider>
    );
};
import ToastProvider from './components/Common/ToastProvider';
import { NotificationProvider } from './context/NotificationContext';

// Layout
import MainLayout from './components/Layout/MainLayout';

// Strony publiczne
import HomePage from './pages/HomePage';
import AllReportsPage from './pages/AllReportsPage';
import InitiativesPage from './pages/InitiativesPage';
import RewardsPage from './pages/RewardsPage';

// Auth
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PasswordResetPage from './pages/PasswordResetPage';
import MyInitiativesPage from './pages/MyInitiativesPage';
import ModerationQueuePage from './pages/ModerationQueuePage';
import CategoryModerationPage from './pages/CategoryModerationPage';

// Strony dla zalogowanego użytkownika
import UserDashboardPage from './pages/UserDashboardPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage.jsx';

// Strony informacyjne i pomoc (Footer + menu „Więcej opcji”)
import SupportPage from './pages/SupportPage';
import RegulaminPage from './pages/RegulaminPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import FaqPage from './pages/FaqPage';
import MediaPage from './pages/MediaPage';
import AboutPage from './pages/AboutPage';
import MyReportsPage from './pages/MyReportsPage';
import AccessibilityDeclarationPage from './pages/AccessibilityDeclarationPage';

// Dodatkowe strony
import AplikacjePage from './pages/AplikacjePage';
import TematyPage from './pages/TematyPage';
import UlubionePage from './pages/UlubionePage';
import WiecejPage from './pages/WiecejPage';

// Admin

// Strażnik tras wymagających zalogowania (opcjonalnie z rolą)
const ProtectedRoute = ({ role }) => {
    const { user, loading } = useAuth();
    
    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
                <CircularProgress />
            </Box>
        );
    }
    
    if (!user) return <Navigate to="/logowanie" replace />;
    const allowed = Array.isArray(role) ? role.includes(user.role) : user.role === role;
    if (role && !allowed) return <Navigate to="/" replace />;
    return <Outlet />;
};

const float = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(5deg); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
`;

const MaintenancePage = ({ onRetry, onDemoMode }) => {
    const [retrying, setRetrying] = useState(false);

    const handleRetry = async () => {
        setRetrying(true);
        try {
            await onRetry();
        } finally {
            setTimeout(() => setRetrying(false), 1500);
        }
    };

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <Box sx={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #0F766E 0%, #134E4A 45%, #0F172A 100%)',
                position: 'relative',
                overflow: 'hidden',
                p: 3,
            }}>
                {/* Floating background circles */}
                {[...Array(6)].map((_, i) => (
                    <Box key={i} sx={{
                        position: 'absolute',
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.06)',
                        width: [120, 200, 80, 160, 100, 240][i],
                        height: [120, 200, 80, 160, 100, 240][i],
                        top: [`10%`, `60%`, `20%`, `70%`, `40%`, `5%`][i],
                        left: [`5%`, `70%`, `80%`, `10%`, `50%`, `40%`][i],
                        animation: `${float} ${[6, 8, 5, 7, 9, 10][i]}s ease-in-out infinite`,
                        animationDelay: `${i * 0.5}s`,
                    }} />
                ))}

                {/* Main content card */}
                <Box sx={{
                    position: 'relative',
                    zIndex: 1,
                    background: 'rgba(255,255,255,0.12)',
                    backdropFilter: 'blur(24px)',
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.2)',
                    p: { xs: 4, sm: 6 },
                    maxWidth: 520,
                    width: '100%',
                    textAlign: 'center',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                }}>
                    {/* Animated icon */}
                    <Box sx={{
                        fontSize: '4rem',
                        mb: 3,
                        animation: `${float} 3s ease-in-out infinite`,
                    }}>
                        <BuildOutlinedIcon sx={{ fontSize: '4rem' }} />
                    </Box>

                    <Typography variant="h3" sx={{
                        fontWeight: 800,
                        color: '#fff',
                        mb: 1.5,
                        fontSize: { xs: '1.75rem', sm: '2.25rem' },
                        letterSpacing: '-0.02em',
                    }}>
                        Trwają prace serwisowe
                    </Typography>

                    <Typography sx={{
                        color: 'rgba(255,255,255,0.8)',
                        fontSize: '1.05rem',
                        lineHeight: 1.7,
                        mb: 4,
                        maxWidth: 400,
                        mx: 'auto',
                    }}>
                        Nasz serwer chwilowo nie odpowiada. Pracujemy nad tym,
                        aby wszystko wróciło do normy jak najszybciej.
                        Przepraszamy za utrudnienia!
                    </Typography>

                    <Button
                        variant="contained"
                        onClick={handleRetry}
                        disabled={retrying}
                        sx={{
                            background: '#fff',
                            color: '#0D9488',
                            fontWeight: 700,
                            fontSize: '1rem',
                            px: 5,
                            py: 1.5,
                            borderRadius: 3,
                            textTransform: 'none',
                            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                            '&:hover': {
                                background: '#f0f0ff',
                                boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
                            },
                            '&:disabled': {
                                background: 'rgba(255,255,255,0.5)',
                                color: 'rgba(13, 148, 136, 0.5)',
                            },
                        }}
                    >
                        {retrying ? (
                            <CircularProgress size={22} sx={{ color: '#0D9488', mr: 1 }} />
                        ) : null}
                        {retrying ? 'Sprawdzam...' : 'Spróbuj ponownie'}
                    </Button>

                    {/* Tryb demo — przeglądanie portalu bez backendu (dane tylko z cache) */}
                    <Button
                        variant="outlined"
                        onClick={onDemoMode}
                        sx={{
                            mt: 2,
                            borderColor: 'rgba(45, 212, 191, 0.6)',
                            color: '#2DD4BF',
                            fontWeight: 700,
                            textTransform: 'none',
                            '&:hover': { borderColor: '#2DD4BF', bgcolor: 'rgba(45, 212, 191, 0.1)' },
                        }}
                    >
                        Kontynuuj w trybie demo (bez serwera)
                    </Button>

                    <Typography sx={{
                        color: 'rgba(255,255,255,0.45)',
                        fontSize: '0.8rem',
                        mt: 4,
                        animation: `${pulse} 2s ease-in-out infinite`,
                    }}>
                        Aktywny Obywatel • System zgłoszeń
                    </Typography>
                </Box>
            </Box>
        </ThemeProvider>
    );
};

const App = () => {
    const [backendDown, setBackendDown] = useState(false);

    useEffect(() => {
        const handleBackendDown = () => setBackendDown(true);
        window.addEventListener('backend-down', handleBackendDown);
        return () => window.removeEventListener('backend-down', handleBackendDown);
    }, []);

    // Health check on app start — detect if backend is completely down
    useEffect(() => {
        const checkBackend = async () => {
            try {
                const baseUrl = import.meta.env.VITE_API_URL ?? '';
                const res = await fetch(`${baseUrl}/api/complaints?page=0&size=1`, {
                    method: 'GET',
                    signal: AbortSignal.timeout(5000),
                });
                if (!res.ok) {
                    setBackendDown(true);
                }
            } catch {
                setBackendDown(true);
            }
        };
        checkBackend();
    }, []);

    const handleRetry = useCallback(async () => {
        try {
            const baseUrl = import.meta.env.VITE_API_URL ?? '';
            const res = await fetch(`${baseUrl}/api/complaints?page=0&size=1`, { method: 'GET' });
            if (res.ok) {
                setBackendDown(false);
                window.location.reload();
            }
        } catch {
            // still down
        }
    }, []);

    if (backendDown) {
        return <MaintenancePage onRetry={handleRetry} onDemoMode={() => setBackendDown(false)} />;
    }

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <AccessibilityProvider>
            <LanguageProvider>
                <PortalLocalizationProvider>
                <AuthProvider>
                    <NotificationProvider>
                        <ToastProvider>
                        <BrowserRouter>
                        <Suspense fallback={(
                            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
                                <CircularProgress sx={{ color: 'var(--accent-turquoise)' }} />
                            </Box>
                        )}>
                        <Routes>
                            {/* Trasy z globalnym headerem */}
                            <Route element={<MainLayout />}>
                                {/* publiczne */}
                                <Route path="/" element={<HomePage />} />
                                <Route path="/mapa" element={<PublicMapPage />} />
                                <Route path="/zgloszenie/:id" element={<ReportDetailPage />} />
                                <Route path="/zgloszenia" element={<AllReportsPage />} />
                                <Route path="/inicjatywy" element={<InitiativesPage />} />
                                <Route path="/statystyki" element={<StatsPage />} />
                                <Route path="/nagrody" element={<RewardsPage />} />

                                {/* Strony z BottomNav (WF-01, WF-04) */}
                                <Route path="/aplikacje" element={<AplikacjePage />} />
                                <Route path="/tematy" element={<TematyPage />} />
                                <Route path="/ulubione" element={<UlubionePage />} />
                                <Route path="/wiecej" element={<WiecejPage />} />

                                {/* Wsparcie i dokumenty (Footer) */}
                                <Route path="/wsparcie" element={<SupportPage />} />
                                <Route path="/regulamin" element={<RegulaminPage />} />
                                <Route path="/polityka-prywatnosci" element={<PrivacyPolicyPage />} />
                                <Route path="/faq" element={<FaqPage />} />
                                <Route path="/dla-mediow" element={<MediaPage />} />
                                <Route path="/o-aplikacji" element={<AboutPage />} />
                                {/* Deklaracja dostępności cyfrowej (ustawa z 4.04.2019) */}
                                <Route path="/deklaracja-dostepnosci" element={<AccessibilityDeclarationPage />} />

                                {/* zalogowany */}
                                <Route element={<ProtectedRoute />}>
                                    <Route path="/dashboard" element={<UserDashboardPage />} />
                                    <Route path="/nowe-zgloszenie" element={<NewReportPage />} />
                                    <Route path="/ustawienia" element={<ProfileSettingsPage />} />
                                    <Route path="/profil" element={<UserProfilePage />} />
                                    <Route path="/moje-inicjatywy" element={<MyInitiativesPage />} />
                                    <Route path="/moje-zgloszenia" element={<MyReportsPage />} />
                                </Route>

                                {/* admin */}
                                <Route element={<ProtectedRoute role="admin" />}>
                                    <Route path="/admin" element={<AdminPage />} />
                                    {/* Strefa Urzędnika — bezpośrednie wejście w 1 klik (S7) */}
                                    <Route path="/strefa-urzednika" element={<StrefaUrzdnikaPage />} />
                                </Route>
                                <Route element={<ProtectedRoute role={["moderator", "admin"]} />}>
                                    <Route path="/moderacja" element={<ModerationQueuePage />} />
                                    <Route path="/moderacja-kategorii" element={<CategoryModerationPage />} />
                                </Route>
                            </Route>

                            {/* Trasy bez layoutu (auth) */}
                            <Route path="/logowanie" element={<LoginPage />} />
                            <Route path="/rejestracja" element={<RegisterPage />} />
                            <Route path="/reset-hasla" element={<PasswordResetPage />} />

                            <Route path="/weryfikacja" element={<VerificationPage />} />
                            {/* 404 */}
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                        </Suspense>
                    </BrowserRouter>
                </ToastProvider>
                </NotificationProvider>
            </AuthProvider>
                </PortalLocalizationProvider>
            </LanguageProvider>
            </AccessibilityProvider>
        </ThemeProvider>
    );
};

export default App;
