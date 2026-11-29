import { createTheme } from '@mui/material/styles';

// Paleta "Soft Turquoise & Deep Navy" — nowoczesny portal miejski.
// Tokeny źródłowe: src/index.css (:root). Kolory są z nimi zestrojone.
const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#14B8A6',     // turkus — główny accent (przyciski, linki, stany aktywne)
            light: '#2DD4BF',
            dark: '#0D9488',
            contrastText: '#FFFFFF',
        },
        secondary: {
            main: '#1E3A8A',     // głęboki granat — drugorzędny accent
            light: '#3B5BC4',
            dark: '#152B66',
        },
        background: {
            default: '#F0F9FA',  // bardzo jasny miętowo-turkusowy bg strony
            paper: '#FFFFFF',
        },
        success: { main: '#10B981' },
        warning: { main: '#F59E0B' },
        error:   { main: '#EF4444' },
        info:    { main: '#0EA5E9' },
        text: {
            primary:   '#0F172A',  // głęboki granat zamiast czerni
            secondary: '#475569',  // przygaszony szaro-granatowy
            disabled:  '#94A3B8',
        },
        divider: 'rgba(15, 23, 42, 0.08)',
    },
    typography: {
        fontFamily: '"Inter", "Segoe UI", "Roboto", "Helvetica", "Arial", sans-serif',
        h1: { fontWeight: 800, fontSize: '2.5rem',   letterSpacing: '-0.02em' },
        h2: { fontWeight: 800, fontSize: '2rem',     letterSpacing: '-0.02em' },
        h3: { fontWeight: 700, fontSize: '1.5rem',   letterSpacing: '-0.01em' },
        h4: { fontWeight: 700, fontSize: '1.25rem' },
        h5: { fontWeight: 600, fontSize: '1.0625rem' },
        h6: { fontWeight: 600, fontSize: '0.9375rem' },
        subtitle1: { fontWeight: 600 },
        body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
        body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
        button: { fontWeight: 600, letterSpacing: 0 },
    },
    shape: {
        borderRadius: 14,
    },
    components: {
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: {
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: 12,
                    padding: '10px 20px',
                },
                sizeLarge: {
                    padding: '14px 26px',
                    fontSize: '1rem',
                },
                containedPrimary: {
                    '&:hover': { backgroundColor: '#0D9488' },
                },
                containedSecondary: {
                    '&:hover': { backgroundColor: '#152B66' },
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: 16,
                    boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.06)',
                    border: '1px solid rgba(15, 23, 42, 0.06)',
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                rounded: { borderRadius: 16 },
            },
        },
        MuiAppBar: {
            defaultProps: { elevation: 0, color: 'inherit' },
            styleOverrides: {
                root: {
                    backgroundColor: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(14px)',
                    borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                    color: '#0F172A',
                },
            },
        },
        MuiBottomNavigation: {
            styleOverrides: {
                root: {
                    height: 68,
                    borderTop: '1px solid rgba(15, 23, 42, 0.06)',
                    backgroundColor: '#FFFFFF',
                },
            },
        },
        MuiBottomNavigationAction: {
            styleOverrides: {
                root: {
                    color: '#94A3B8',
                    '&.Mui-selected': { color: '#0D9488' },
                    minWidth: 0,
                    padding: '6px 8px',
                },
                label: {
                    fontSize: '0.75rem',
                    '&.Mui-selected': { fontSize: '0.75rem' },
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    borderRadius: 999,
                    fontWeight: 500,
                },
            },
        },
        MuiTextField: {
            defaultProps: { variant: 'outlined' },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    backgroundColor: '#FFFFFF',
                },
            },
        },
        MuiLink: {
            defaultProps: { underline: 'hover' },
        },
    },
});

export default theme;
