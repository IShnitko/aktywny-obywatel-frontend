// LanguageSwitcher.jsx — kompaktowy przełącznik języka PL | EN | RU w Headerze.
// Zmiana języka jest natychmiastowa (bez przeładowania strony) i trwała
// (localStorage 'ao_lang', obsłużone w LanguageContext).
import { useState } from 'react';
import { Button, Menu, MenuItem, Box, Typography, Stack } from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';
import CheckIcon from '@mui/icons-material/Check';
import { useLanguage, LANGUAGES } from '../../i18n/LanguageContext';

const LanguageSwitcher = () => {
    const { lang, setLang, t } = useLanguage();
    const [anchorEl, setAnchorEl] = useState(null);
    const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

    return (
        <>
            <Button
                onClick={(e) => setAnchorEl(e.currentTarget)}
                size="small"
                startIcon={<LanguageIcon sx={{ fontSize: 18 }} />}
                aria-label={t('lang.switch')}
                sx={{
                    textTransform: 'none',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    color: 'var(--text-primary)',
                    bgcolor: 'var(--bg-primary)',
                    px: 1.1,
                    minWidth: 0,
                    borderRadius: '10px',
                    '& .MuiButton-startIcon': { mr: 0.4 },
                    '&:hover': { bgcolor: 'var(--bg-secondary)', color: 'var(--accent-turquoise-hover)' },
                }}
            >
                {current.code.toUpperCase()}
            </Button>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                slotProps={{ paper: { sx: { borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.08)', minWidth: 190 } } }}
            >
                <Typography variant="caption" sx={{ display: 'block', px: 2, pt: 1, pb: 0.5, fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
                    {t('lang.switch').toUpperCase()}
                </Typography>
                {LANGUAGES.map((l) => (
                    <MenuItem
                        key={l.code}
                        onClick={() => { setLang(l.code); setAnchorEl(null); }}
                        selected={l.code === lang}
                        sx={{ py: 1, fontWeight: l.code === lang ? 800 : 500 }}
                    >
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ width: '100%' }}>
                            <Box component="span" sx={{ fontSize: '0.9rem', fontWeight: 900, color: l.code === lang ? 'var(--accent-turquoise-hover)' : 'var(--text-secondary)', width: 24, textAlign: 'center' }}>{l.code.toUpperCase()}</Box>
                            <Box component="span" sx={{ flex: 1 }}>{l.label}</Box>
                            {l.code === lang && <CheckIcon sx={{ fontSize: 17, color: 'var(--accent-turquoise)' }} />}
                        </Stack>
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
};

export default LanguageSwitcher;
