// ErrorReportModal.jsx — okno „Zgłoś błąd na stronie” (Ctrl+Enter / klik w stopce).
// Automatycznie podstawia zaznaczony tekst (window.getSelection) i aktualną ścieżkę.
import { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
    Typography, Box, Alert,
} from '@mui/material';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import { useLanguage } from '../../i18n/LanguageContext';

const ErrorReportModal = ({ open, onClose }) => {
    const { t } = useLanguage();
    const [comment, setComment] = useState('');
    const [sent, setSent] = useState(false);

    // Tekst zaznaczony w momencie otwarcia okna (przekazany globalnie z MainLayout)
    const selected = (typeof window !== 'undefined' && window.__aoErrorSelection) || '';

    const handleClose = () => {
        setComment('');
        setSent(false);
        window.__aoErrorSelection = '';
        onClose?.();
    };

    const handleSubmit = () => {
        // Prototyp — treść trafia do konsoli redakcji; w wersji produkcyjnej
        // dołączyłby tu endpoint /api/feedback/error-reports.
        console.info('[ERROR-REPORT]', {
            selected,
            comment,
            page: window.location.pathname,
            at: new Date().toISOString(),
        });
        setSent(true);
        setTimeout(handleClose, 1800);
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Box sx={{
                    width: 40, height: 40, borderRadius: '12px', flexShrink: 0,
                    bgcolor: 'rgba(245, 158, 11, 0.14)', color: '#D97706',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <BugReportOutlinedIcon />
                </Box>
                {t('errorReport.title')}
            </DialogTitle>
            <DialogContent dividers>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {t('errorReport.subtitle')}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', mb: 0.5 }}>
                    {t('errorReport.selectedText')}
                </Typography>
                <Box sx={{
                    p: 1.25, bgcolor: 'var(--bg-secondary)', borderRadius: '10px',
                    border: '1px dashed rgba(15, 23, 42, 0.15)', mb: 2,
                    fontStyle: selected ? 'italic' : 'normal', color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '0.85rem',
                }}>
                    {selected ? `„${selected}”` : t('errorReport.selectedNone')}
                </Box>
                <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label={t('errorReport.comment')}
                    placeholder={t('errorReport.commentPlaceholder')}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {t('errorReport.page')}: {typeof window !== 'undefined' ? window.location.pathname : ''}
                </Typography>
                {sent && <Alert severity="success" sx={{ mt: 2 }}>{t('errorReport.success')}</Alert>}
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} sx={{ textTransform: 'none', fontWeight: 700 }}>
                    {t('common.cancel')}
                </Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 800, textTransform: 'none', '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}
                >
                    {t('errorReport.submit')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ErrorReportModal;
