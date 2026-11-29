// AccessibilityPanel.jsx — kompaktowy panel dostępności w nagłówku portalu.
// Przełączniki: wysoki kontrast oraz rozmiar tekstu 100% / 125% / 150%
// (WCAG 2.1 AA — 1.4.3 Contrast, 1.4.4 Resize text). Stan trwały w localStorage
// przez AccessibilityContext.
import { useState } from 'react';
import {
    IconButton, Menu, MenuItem, Switch, Typography, Divider, Box,
} from '@mui/material';
import AccessibilityNewOutlinedIcon from '@mui/icons-material/AccessibilityNewOutlined';
import CheckIcon from '@mui/icons-material/Check';
import { useAccessibility, FONT_SCALES } from '../../context/AccessibilityContext';
import { useLanguage } from '../../i18n/LanguageContext';

const AccessibilityPanel = () => {
    const [anchorEl, setAnchorEl] = useState(null);
    const { highContrast, fontScale, setHighContrast, setFontScale } = useAccessibility();
    const { t } = useLanguage();

    const open = Boolean(anchorEl);

    return (
        <>
            <IconButton
                onClick={(e) => setAnchorEl(e.currentTarget)}
                size="small"
                aria-label={t('a11y.panel.title')}
                aria-haspopup="true"
                aria-expanded={open}
                sx={{
                    color: 'var(--text-primary)',
                    bgcolor: 'var(--bg-primary)',
                    '&:hover': { bgcolor: 'var(--bg-secondary)' },
                }}
            >
                <AccessibilityNewOutlinedIcon fontSize="small" />
            </IconButton>
            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={() => setAnchorEl(null)}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                slotProps={{ paper: { sx: { borderRadius: 'var(--radius-card)', border: '1px solid rgba(15, 23, 42, 0.08)', minWidth: 240, p: 0.5 } } }}
            >
                <Typography variant="caption" sx={{ display: 'block', px: 1.5, pt: 1, pb: 0.5, color: 'var(--text-secondary)', fontWeight: 800, letterSpacing: '0.08em' }}>
                    {t('a11y.panel.title')}
                </Typography>

                {/* Wysoki kontrast */}
                <MenuItem
                    onClick={() => setHighContrast(!highContrast)}
                    sx={{ py: 1, gap: 1 }}
                >
                    <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {t('a11y.panel.highContrast')}
                        </Typography>
                    </Box>
                    <Switch
                        checked={highContrast}
                        inputProps={{ 'aria-label': t('a11y.panel.highContrast') }}
                        onClick={(e) => e.stopPropagation()}
                        sx={{ ml: 1 }}
                    />
                </MenuItem>

                <Divider sx={{ my: 0.5 }} />

                {/* Rozmiar tekstu 100 / 125 / 150 */}
                <MenuItem disableRipple disableTouchRipple sx={{ cursor: 'default', py: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--text-primary)', width: '100%' }}>
                        {t('a11y.panel.fontSize')}
                    </Typography>
                </MenuItem>
                <Box sx={{ display: 'flex', gap: 0.75, px: 1.5, pb: 1.25 }}>
                    {FONT_SCALES.map((scale) => (
                        <Box
                            key={scale}
                            component="button"
                            type="button"
                            onClick={() => setFontScale(scale)}
                            aria-pressed={fontScale === scale}
                            sx={{
                                flexGrow: 1,
                                py: 0.75,
                                borderRadius: '10px',
                                border: '1px solid rgba(15, 23, 42, 0.14)',
                                bgcolor: fontScale === scale ? 'var(--accent-turquoise)' : 'var(--surface-white)',
                                color: fontScale === scale ? '#fff' : 'var(--text-primary)',
                                fontWeight: 800,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 0.5,
                                '&:hover': { borderColor: 'var(--accent-turquoise-hover)' },
                                '&:focus-visible': { outline: '3px solid var(--accent-turquoise-hover)', outlineOffset: 1 },
                            }}
                        >
                            {fontScale === scale && <CheckIcon sx={{ fontSize: 14 }} aria-hidden="true" />}
                            {scale}%
                        </Box>
                    ))}
                </Box>
            </Menu>
        </>
    );
};

export default AccessibilityPanel;
