// LanguageContext.jsx — ręczna, profesjonalna lokalizacja portalu (PL / EN / RU).
// Bez autotłumaczeń: pełne słowniki trzymane w src/locales/{pl,en,ru}.json.
// Wybór języka zapisywany w localStorage ('ao_lang') i natychmiast podmienia
// cały interfejs bez przeładowania strony.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import pl from '../locales/pl.json';
import en from '../locales/en.json';
import ru from '../locales/ru.json';

export const LANGUAGES = [
    { code: 'pl', label: 'Polski', flag: '' },
    { code: 'en', label: 'English', flag: '' },
    { code: 'ru', label: 'Русский', flag: '' },
];

const DICTS = { pl, en, ru };
const LANG_KEY = 'ao_lang';

const resolve = (dict, path) => {
    if (!dict) return undefined;
    return path.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), dict);
};

const interpolate = (text, params) => {
    if (!params) return text;
    return Object.entries(params).reduce(
        (acc, [key, value]) => acc.replaceAll(`{{${key}}}`, String(value)),
        text,
    );
};

const LanguageContext = createContext(null);

const initialLang = () => {
    try {
        const saved = localStorage.getItem(LANG_KEY);
        if (saved && DICTS[saved]) return saved;
    } catch { /* prywatny tryb przeglądarki — zostaje PL */ }
    return 'pl';
};

export const LanguageProvider = ({ children }) => {
    const [lang, setLangState] = useState(initialLang);

    useEffect(() => {
        document.documentElement.lang = lang;
        try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ }
    }, [lang]);

    const setLang = useCallback((code) => {
        if (DICTS[code]) setLangState(code);
    }, []);

    const t = useCallback((key, params) => {
        const value = resolve(DICTS[lang], key) ?? resolve(DICTS.pl, key) ?? key;
        return interpolate(value, params);
    }, [lang]);

    /** Etykieta kategorii backendu w aktualnym języku (roads → „Drogi i ulice”/„Roads”/„Дороги”). */
    const tCategory = useCallback((id) => {
        if (!id) return '';
        return t(`categories.${id}`);
    }, [t]);

    /** Etykieta statusu zgłoszenia (NEW / ROUTED / …) w aktualnym języku. */
    const tStatus = useCallback((code) => (code ? t(`status.${code}`) : ''), [t]);

    /** Etykieta etapu inicjatywy (PROPOSING / VOTING_ACTIVE / …). */
    const tInitiativeStage = useCallback((code) => (code ? t(`initiative.stages.${code}`) : ''), [t]);

    const value = useMemo(() => ({
        lang,
        setLang,
        t,
        tCategory,
        tStatus,
        tInitiativeStage,
    }), [lang, setLang, t, tCategory, tStatus, tInitiativeStage]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
    const ctx = useContext(LanguageContext);
    // Bezpieczny fallback dla testów/izolowanych sekcji — zawsze PL.
    return ctx ?? {
        lang: 'pl',
        setLang: () => {},
        t: (key, params) => interpolate(resolve(pl, key) ?? key, params),
        tCategory: (id) => (id ? resolve(pl, `categories.${id}`) ?? id : ''),
        tStatus: (code) => (code ? resolve(pl, `status.${code}`) ?? code : ''),
        tInitiativeStage: (code) => (code ? resolve(pl, `initiative.stages.${code}`) ?? code : ''),
    };
};

export default LanguageContext;
