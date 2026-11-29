// PropertyBottomSheet.jsx — dolna karta szczegółów zgłoszenia na mapie.
// КЛЮЧЕВОЕ: обёртка имеет pointer-events: none, сама карточка — auto,
// поэтому клики в пустом месте проходят на карту (можно двигать и зумить
// при открытой карточке). Пружинная анимация подъёма снизу.
// Faza 3 (WCAG 2.1 AA): karta zachowuje się jak dialog — pułapka fokusa,
// zamknięcie klawiszem Escape, role="dialog" z nazwą zgłoszenia.
import {
    Box, Typography, IconButton, Button, Divider, Stack, Chip, Dialog,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useState, useEffect } from 'react';
import { complaintService } from '../../services/complaintService';
import { useNavigate } from 'react-router-dom';
import { STATUS_COLORS } from '../../config/mapConfig';
import { useLanguage } from '../../i18n/LanguageContext';
import useFocusTrap from '../../hooks/useFocusTrap';
import ReportPhoto from '../Common/ReportPhoto';

const PropertyBottomSheet = ({
    open,
    onClose,
    property,
}) => {
    const navigate = useNavigate();
    const { t, tCategory, tStatus } = useLanguage();
    const [attachments, setAttachments] = useState([]);
    const [selectedImage, setSelectedImage] = useState(null);
    // Отложенное «вхождение», чтобы CSS-переход подъёма сработал после монтирования
    const [entered, setEntered] = useState(false);
    // Pułapka fokusa aktywna, gdy karta otwarta i ma zawartość (WCAG 2.4.3)
    const sheetRef = useFocusTrap(open && Boolean(property));
    const onSheetKeyDown = (e) => {
        if (e.key === 'Escape') onClose?.();
    };

    useEffect(() => {
        if (open && property?.id) {
            complaintService.getAttachments(property.id)
                .then((att) => setAttachments(att || []))
                .catch(() => setAttachments([]));
            const raf = requestAnimationFrame(() => setEntered(true));
            return () => {
                cancelAnimationFrame(raf);
                setEntered(false);
            };
        }
        setEntered(false);
        setAttachments([]);
        return undefined;
    }, [open, property?.id]);

    if (!property) return null;

    const visible = open && entered;

    return (
        // Обёртка НЕ перехватывает клики — свободная область пропускает их на карту
        <Box
            sx={{
                position: 'absolute',
                left: 0, right: 0, bottom: 0,
                display: 'flex',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 1100,
                px: { xs: 1, md: 2 },
                pb: { xs: 1.25, md: 2 },
            }}
        >
            <Box
                ref={sheetRef}
                role="dialog"
                aria-modal="true"
                aria-label={property.title}
                onKeyDown={onSheetKeyDown}
                sx={{
                    pointerEvents: 'auto',
                    width: '100%',
                    maxWidth: 560,
                    bgcolor: '#FFFFFF',
                    borderRadius: '20px 20px 16px 16px',
                    boxShadow: '0 -6px 40px rgba(15, 23, 42, 0.22)',
                    borderTop: '3px solid var(--accent-turquoise)',
                    overflow: 'hidden',
                    transform: visible ? 'translateY(0)' : 'translateY(110%)',
                    opacity: visible ? 1 : 0,
                    // Пружинная анимация (ease-out-back) + плавное появление
                    transition: 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease-out',
                }}>
                {/* Ручка перетаскивания (визуальная) */}
                <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.25, pb: 0.5 }}>
                    <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'rgba(15, 23, 42, 0.18)' }} />
                </Box>

                {/* Zdjęcie zgłoszenia — załącznik z bazy lub tematyczna fotoplastyka */}
                <ReportPhoto report={property} height={150} />
                <Box sx={{ px: 2.25, pb: 1, pt: 1.5 }}>
                    <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
                        <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={0.75} sx={{ mb: 0.75, flexWrap: 'wrap', gap: 0.5 }}>
                                <Chip
                                    label={tStatus(property.status)}
                                    size="small"
                                    sx={{
                                        bgcolor: `${STATUS_COLORS[property.status] || '#757575'}1A`,
                                        color: STATUS_COLORS[property.status] || '#757575',
                                        fontWeight: 800,
                                        height: 22,
                                        whiteSpace: 'nowrap',
                                    }}
                                />
                                <Chip
                                    label={tCategory(property.category)}
                                    size="small"
                                    variant="outlined"
                                    sx={{ height: 22, whiteSpace: 'nowrap' }}
                                />
                            </Stack>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
                                {property.title}
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.5, color: 'var(--text-secondary)' }}>
                                <LocationOnOutlinedIcon sx={{ fontSize: 15 }} />
                                <Typography variant="body2" noWrap>
                                    {property.address}
                                </Typography>
                            </Stack>
                            {property.author && (
                                <Typography variant="caption" color="primary.main" sx={{ display: 'block', mt: 0.5, fontWeight: 500 }}>
                                    {t('report.detail.author', { name: `${property.author.firstName} (${property.author.email})` })}
                                </Typography>
                            )}
                        </Box>
                        <IconButton size="small" onClick={onClose} aria-label="Zamknij" sx={{ flexShrink: 0 }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Stack>

                    <Divider sx={{ my: 1.25 }} />

                    <Typography
                        variant="body2"
                        sx={{
                            color: 'var(--text-secondary)',
                            whiteSpace: 'pre-wrap',
                            display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                        }}
                    >
                        {property.description || t('common.noDescription')}
                    </Typography>

                    {attachments && attachments.length > 0 && (
                        <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1, mt: 1.25 }}>
                            {attachments.map((att) => (
                                <Box
                                    key={att.id}
                                    component="img"
                                    src={`/api/complaints/attachments/${att.id}/download`}
                                    alt="Załącznik"
                                    onClick={() => setSelectedImage(`/api/complaints/attachments/${att.id}/download`)}
                                    sx={{
                                        height: 88,
                                        borderRadius: 1.5,
                                        objectFit: 'cover',
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        cursor: 'pointer',
                                        flexShrink: 0,
                                    }}
                                />
                            ))}
                        </Stack>
                    )}

                    <Button
                        variant="contained"
                        fullWidth
                        size="large"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => navigate(`/zgloszenie/${property.id}`)}
                        sx={{
                            mt: 1.5, mb: 1.5,
                            bgcolor: 'var(--accent-turquoise)',
                            fontWeight: 800,
                            py: 1.25,
                            '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                        }}
                    >
                        {t('common.enterReport')}
                    </Button>
                </Box>
            </Box>

            {/* Modal ze zdjęciem */}
            <Dialog open={!!selectedImage} onClose={() => setSelectedImage(null)} maxWidth="md">
                <Box sx={{ position: 'relative' }}>
                    <IconButton
                        onClick={() => setSelectedImage(null)}
                        sx={{ position: 'absolute', right: 8, top: 8, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }, zIndex: 1 }}
                    >
                        <CloseIcon />
                    </IconButton>
                    <Box component="img" src={selectedImage} sx={{ width: '100%', height: 'auto', display: 'block', maxHeight: '90vh', objectFit: 'contain' }} />
                </Box>
            </Dialog>
        </Box>
    );
};

export default PropertyBottomSheet;
