// AccessibilityContext.jsx — preferencje dostępności użytkownika (WCAG 2.1 AA):
// wysoki kontrast oraz skalowanie tekstu (100% / 125% / 150%). Wybór zapisywany
// w localStorage ('ao_a11y') i stosowany natychmiast przez atrybuty na <html>:
//  - data-contrast="high" → przełączanie tokenów CSS w index.css,
//  - font-size w % na <html> → skaluje całą typografię opartą na rem.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const A11Y_KEY = 'ao_a11y';
export const FONT_SCALES = [100, 125, 150];

const initialPrefs = () => {
    const defaults = { highContrast: false, fontScale: 100 };
    try {
        const raw = localStorage.getItem(A11Y_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
            highContrast: Boolean(parsed?.highContrast),
            fontScale: FONT_SCALES.includes(parsed?.fontScale) ? parsed.fontScale : 100,
        };
    } catch {
        return defaults;
    }
};

const applyPrefs = ({ highContrast, fontScale }) => {
    const root = document.documentElement;
    if (highContrast) {
        root.setAttribute('data-contrast', 'high');
    } else {
        root.removeAttribute('data-contrast');
    }
    root.style.fontSize = `${fontScale}%`;
};

const AccessibilityContext = createContext(null);

export const AccessibilityProvider = ({ children }) => {
    const [prefs, setPrefs] = useState(initialPrefs);

    // Zastosuj preferencje przy starcie aplikacji (bez migania domyślnym wyglądem)
    useEffect(() => {
        applyPrefs(prefs);
    }, [prefs]);

    const setHighContrast = useCallback((value) => {
        setPrefs((p) => ({ ...p, highContrast: Boolean(value) }));
    }, []);

    const setFontScale = useCallback((scale) => {
        if (!FONT_SCALES.includes(scale)) return;
        setPrefs((p) => ({ ...p, fontScale: scale }));
    }, []);

    // Zapis w localStorage tylko po zmianie (nie w applyPrefs — init nie nadpisuje)
    useEffect(() => {
        try { localStorage.setItem(A11Y_KEY, JSON.stringify(prefs)); } catch { /* tryb prywatny */ }
    }, [prefs]);

    const value = useMemo(() => ({
        highContrast: prefs.highContrast,
        fontScale: prefs.fontScale,
        setHighContrast,
        setFontScale,
    }), [prefs, setHighContrast, setFontScale]);

    return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
};

export const useAccessibility = () => {
    const ctx = useContext(AccessibilityContext);
    // Bezpieczny fallback dla testów — domyślne preferencje bez trwałego efektu.
    return ctx ?? {
        highContrast: false,
        fontScale: 100,
        setHighContrast: () => {},
        setFontScale: () => {},
    };
};

export default AccessibilityContext;
