import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import Navbar from './Navbar';
import Footer from './Footer';
import BottomNav from './BottomNav';
import ErrorReportModal from '../Common/ErrorReportModal';

// Trasy bez stopki (pełnoekranowa mapa pod globalnym headerem)
const HIDE_FOOTER_ROUTES = ['/mapa'];

const MainLayout = () => {
    const { pathname } = useLocation();
    const hideFooter = HIDE_FOOTER_ROUTES.includes(pathname);
    const [errorModalOpen, setErrorModalOpen] = useState(false);

    // Silnik „Zauważyłeś błąd? Ctrl+Enter” — globalny listener.
    // Ctrl/Cmd + Enter przy zaznaczonym tekście otwiera okno zgłoszenia błędu
    // z automatycznie podstawionym fragmentem.
    const openErrorModal = useCallback(() => {
        try {
            const selection = window.getSelection?.()?.toString() ?? '';
            if (selection) window.__aoErrorSelection = selection.trim();
        } catch { /* brak Selection API — okno i tak się otworzy */ }
        setErrorModalOpen(true);
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                openErrorModal();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [openErrorModal]);

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
                bgcolor: 'var(--bg-primary)',
            }}
        >
            {/* Globalny header — widoczny na każdej stronie, w tym /mapa i /zgloszenie/:id */}
            <Navbar />

            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    // padding-bottom, żeby content nie był przykryty dolną nawigacją
                    pb: { xs: '72px', md: 0 },
                }}
            >
                <Outlet />
            </Box>

            {!hideFooter && <Footer onErrorClick={openErrorModal} />}

            {/* Dolna nawigacja — widoczna tylko na mobile, jak w Nasz Gorod */}
            <BottomNav />

            <ErrorReportModal open={errorModalOpen} onClose={() => setErrorModalOpen(false)} />
        </Box>
    );
};

export default MainLayout;
