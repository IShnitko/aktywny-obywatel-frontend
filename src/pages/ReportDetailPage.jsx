import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
    Container, Box, Stack, Typography, Chip, Paper, Grid, Button, IconButton,
    Divider, Dialog, Alert, CircularProgress
} from '@mui/material';
import {
    Timeline, TimelineItem, TimelineSeparator, TimelineDot, TimelineConnector, TimelineContent, TimelineOppositeContent,
} from '@mui/lab';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CancelIcon from '@mui/icons-material/Cancel';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WhatshotIcon from '@mui/icons-material/Whatshot';
import { MapContainer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

import { STATUS_COLORS, WROCLAW_CENTER, MAP_CONTAINER_MAX_ZOOM } from '../config/mapConfig';
import PortalTileLayer from '../components/Map/PortalTileLayer';
import PhotoGallery from '../components/Common/PhotoGallery';
import { useLanguage } from '../i18n/LanguageContext';
import { getInitiativeState, initiativeStateLabel } from '../utils/initiativeState';
import ReportPhoto from '../components/Common/ReportPhoto';
import { createColoredIcon } from '../utils/leafletIcons';
import { complaintService } from '../services/complaintService';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { BACKEND_CATEGORY_TO_LABEL } from '../config/reportCategories';
import { getCategoryIcon } from '../config/categoryIcons';
import UrgentBadge from '../components/Common/UrgentBadge';
import InitiativeLifecyclePanel from '../components/Community/InitiativeLifecyclePanel';
import AdminControlPanel from '../components/Admin/AdminControlPanel';
import DiscussionPanel from '../components/Community/DiscussionPanel';

// WF-16: pełna historia zgłoszenia. WF-04 dla gościa — bez danych zgłaszającego.

// Pełny przebieg statusów (WF-28: każda zmiana loguje poprzedni status + timestamp).
const STATUS_STEPS = ['złożone', 'przyjęte', 'w realizacji', 'zakończone'];

const statusIcon = (status) => {
    switch (status) {
        case 'RESOLVED':   return <CheckCircleIcon />;
        case 'ROUTED':
        case 'IN_PROGRESS': return <HourglassEmptyIcon />;
        case 'ARCHIVED':   return <CancelIcon />;
        case 'NEW':        return <SendIcon />;
        default:           return <AccessTimeIcon />;
    }
};

// Prototyp — generujemy mockowaną historię na podstawie statusu końcowego
const buildHistory = (report, t) => {
    if (report.history && Array.isArray(report.history) && report.history.length > 0) {
        return [...report.history].reverse().map(h => ({
            status: h.newStatus,
            at: new Date(h.createdAt).toLocaleString('pl-PL'),
            comment: h.comment || (h.source === 'SYSTEM' ? t('report.detail.historySystem') : ''),
            source: h.source
        }));
    }

    const base = new Date(report.createdAt);
    const addDays = (d) => { const x = new Date(base); x.setDate(x.getDate() + d); return x.toLocaleDateString('pl-PL'); };

    const entries = [{ status: 'NEW', at: addDays(0), comment: t('report.detail.historyNew') }];
    if (report.status === 'ARCHIVED') {
        entries.push({ status: 'ARCHIVED', at: addDays(2), comment: t('report.detail.historyArchived') });
        return entries;
    }
    return entries;
};

const ReportDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { t, tCategory, tStatus } = useLanguage();
    const [report, setReport] = useState(null);
    const [attachments, setAttachments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    // Kwalifikacja (APPROVED) — przełącza panel inicjatywy w tryb „Zostań organizatorem”
    // Stan pilności zgłoszenia (potwierdzane przyciskiem pilności)
    const [urgentState, setUrgentState] = useState({ urgent: false, votes: 0, confirmedByMe: false });
    const [urgentBusy, setUrgentBusy] = useState(false);

    useEffect(() => {
        let mounted = true;
        // AbortController — przerwane żądania nie aktualizują stanu po odmontowaniu
        const controller = new AbortController();
        const fetchReport = async () => {
            try {
                let data;
                if (user?.isAdmin) {
                    const response = await adminService.getReportById(id);
                    data = { ...response.complaint, author: response.author };
                } else {
                    data = await complaintService.getById(id);
                }

                if (!mounted) return;
                setReport(data);

                // Stan pilności z DTO (urgentVotes dochodzi z backendu)
                setUrgentState({
                    urgent: Boolean(data.urgent),
                    votes: data.urgentVotes ?? 0,
                    confirmedByMe: false,
                });

                // Increment view count exactly once when opening the page
                complaintService.incrementView(id).catch(err => console.error("Failed to increment view", err));

                try {
                    const attData = await complaintService.getAttachments(id);
                    if (mounted) setAttachments(attData || []);
                } catch (err) {
                    console.error("Failed to fetch attachments:", err);
                    if (mounted) setAttachments([]);
                }
            } catch (err) {
                console.error("Failed to fetch report detail:", err);
                if (mounted) setError(true);
            } finally {
                if (mounted) setLoading(false);
            }
        };
        fetchReport();
        return () => {
            mounted = false;
            controller.abort();
        };
    }, [id, user?.isAdmin]);

    // Bezpieczny powrót: navigate(-1) tylko gdy istnieje historia w tej aplikacji;
    // w przeciwnym razie trafiamy na listę zgłoszeń (nigdy w pętlę nawigacji).
    const handleBack = () => {
        const idx = window.history.state?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate('/zgloszenia');
    };

    if (loading) {
        return (
            <Container sx={{ py: 4 }}>
                <Typography variant="h6">{t('report.detail.loading')}</Typography>
            </Container>
        );
    }

    if (error || !report) {
        return (
            <Container sx={{ py: 4 }}>
                <Typography variant="h6">{t('report.detail.notFound')}</Typography>
                <Button component={RouterLink} to="/mapa" sx={{ mt: 2 }}>
                    {t('report.detail.backToMap')}
                </Button>
            </Container>
        );
    }

    const history = buildHistory(report, t);

    // Klatki galerii — załączniki z bazy; gdy brak plików, kadr rozwiązuje ReportPhoto
    const galleryPhotos = Array.isArray(attachments)
        ? attachments.map((att) => ({ src: `/api/complaints/attachments/${att.id}/download` }))
        : [];

    // Chipy kotwicowe — szybki skok do sekcji (układ dwukolumnowy na lg, jedna kolumna niżej)
    const scrollToAnchor = (anchorId) => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const anchors = [
        { id: 'opis', label: t('report.detail.anchorDescription') },
        { id: 'inicjatywa', label: t('report.detail.anchorInitiative') },
        { id: 'dyskusja', label: t('report.detail.anchorDiscussion') },
        { id: 'mapa', label: t('report.detail.anchorMap') },
        { id: 'historia', label: t('report.detail.anchorHistory') },
    ];

    // Przełączenie potwierdzenia pilności (realny endpoint backendu)
    const toggleUrgent = async () => {
        if (!user) {
            navigate('/logowanie', { state: { from: { pathname: `/zgloszenie/${id}` } } });
            return;
        }
        setUrgentBusy(true);
        try {
            const result = await complaintService.setUrgentConfirmation(id, !urgentState.confirmedByMe);
            setUrgentState(result);
        } catch (err) {
            console.error('Nie udało się zaktualizować pilności:', err);
        } finally {
            setUrgentBusy(false);
        }
    };

    return (
        <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
            {/* Globalny header widoczny nad stroną — przycisk „Wróć” mieszka w treści */}
            <Container maxWidth="lg" sx={{ py: 3 }}>
                {/* Wróć — wewnątrz kontentu, pod globalnym headerem */}
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={handleBack}
                    sx={{
                        alignSelf: 'flex-start',
                        color: 'var(--text-navy)',
                        fontWeight: 700,
                        textTransform: 'none',
                        px: 1.5,
                        mb: 1.5,
                        '&:hover': { bgcolor: 'rgba(20, 184, 166, 0.08)' },
                    }}
                >
                    {t('common.back')}
                </Button>

                {/* Chipy kotwicowe — szybki skok do sekcji na wąskich ekranach */}
                <Stack
                    direction="row"
                    spacing={1}
                    sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}
                >
                    {anchors.map((a) => (
                        <Chip
                            key={a.id}
                            label={a.label}
                            size="small"
                            clickable
                            onClick={() => scrollToAnchor(a.id)}
                            sx={{
                                fontWeight: 600,
                                borderRadius: '999px',
                                bgcolor: 'var(--surface-white)',
                                border: '1px solid rgba(20, 184, 166, 0.35)',
                                color: 'var(--text-navy)',
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: 'var(--accent-turquoise)',
                                    boxShadow: 'var(--shadow-card)',
                                },
                            }}
                        />
                    ))}
                </Stack>

                {/* Asymetryczny układ dwukolumnowy (lg): treść 7 : panel boczny 5 */}
                <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
                    gap: { xs: 2, lg: 3 },
                    alignItems: 'start',
                }}>
                    {/* Lewa kolumna: karta problemu, inicjatywa, dyskusja */}
                    <Stack spacing={2}>
                        <Paper id="opis" className="ao-anchor" sx={{ p: 2.5, overflow: 'hidden' }}>
                            {/* Główne zdjęcie zgłoszenia — oprawiona galeria załączników
                                z płynnym fade-in / fade-out albo tematyczna fotoplastyka */}
                            {galleryPhotos.length > 0 ? (
                                <Box sx={{ mb: 1.5 }}>
                                    <PhotoGallery
                                        photos={galleryPhotos}
                                        height={320}
                                        onImageClick={(src) => setSelectedImage(src)}
                                    />
                                </Box>
                            ) : (
                                <Box sx={{
                                    mb: 1.5,
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    border: '1px solid rgba(20, 184, 166, 0.45)',
                                    boxShadow: 'var(--shadow-card)',
                                }}>
                                    <ReportPhoto report={report} height={300} />
                                </Box>
                            )}
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
                                <Chip label={t('report.detail.idChip', { id: report.id })} size="small" sx={{ fontWeight: 700, bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)' }} />
                                {(() => {
                                    const { Icon, color } = getCategoryIcon(report.category);
                                    return (
                                        <Box sx={{
                                            width: 30, height: 30, borderRadius: '9px',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            bgcolor: `${color}1A`, color, flexShrink: 0,
                                        }} title={tCategory(report.category)}>
                                            <Icon size={17} strokeWidth={2.1} />
                                        </Box>
                                    );
                                })()}
                                <Chip label={tCategory(report.category)} size="small" />
                                {report.assignedDepartment && (
                                    <Chip
                                        label={report.assignedDepartment}
                                        size="small"
                                        variant="outlined"
                                        color="primary"
                                    />
                                )}
                                {/* Wspólny stan inicjatywy/zgłoszenia — to samo źródło, co na /inicjatywy */}
                                <Chip
                                    label={initiativeStateLabel(t, getInitiativeState(report), report.status)}
                                    size="small"
                                    sx={{
                                        bgcolor: getInitiativeState(report).color,
                                        color: 'white',
                                        fontWeight: 600,
                                    }}
                                />
                                {urgentState.urgent && <UrgentBadge votes={urgentState.votes} />}
                            </Stack>
                            {/* Tytuł zgłoszenia = jedyne h1 strony szczegółów (struktura WCAG) */}
                            <Typography component="h1" variant="h5" fontWeight={700} gutterBottom>
                                {report.title}
                            </Typography>
                            {report.author && (
                                <Typography variant="body2" color="primary.main" fontWeight={500} sx={{ mb: 1 }}>
                                    {t('report.detail.author', { name: `${report.author.firstName} (${report.author.email})` })}
                                </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                                {t('report.detail.createdAt', { date: new Date(report.createdAt).toLocaleString() })}
                                <span style={{ margin: '0 4px' }}>•</span>
                                <VisibilityIcon fontSize="small" /> {report.viewCount || 0}
                            </Typography>
                            <Divider sx={{ my: 1.5 }} />
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                                {report.description}
                            </Typography>
                        </Paper>

                        {/* Cykl życia inicjatywy mieszkańców — 6 etapów: propozycja,
                            auto-weryfikacja, akceptacja urzędu, głosowanie, hub akcji
                            z check-inem i raport „BYŁO / STAŁO SIĘ”. */}
                        <Box id="inicjatywa" className="ao-anchor">
                            <InitiativeLifecyclePanel
                                complaint={report}
                                complaintId={report.id}
                                onResolved={() => window.location.reload()}
                            />
                        </Box>

                        <Box id="dyskusja" className="ao-anchor">
                            <DiscussionPanel complaintId={report.id} />
                        </Box>
                    </Stack>

                    {/* Prawa kolumna (lg): „przyklejona” przy przewijaniu — pilność,
                        panel urzędu, mini-mapa i chronologia zgłoszenia */}
                    <Stack
                        spacing={2}
                        sx={{
                            alignSelf: 'start',
                            position: { lg: 'sticky' },
                            top: { lg: '96px' },
                        }}
                    >
                        {/* Panel pilności — „Oznacz jako pilne” z licznikiem potwierdzeń */}
                        <Paper sx={{ p: 2.5, border: '1px solid', borderColor: urgentState.urgent ? 'rgba(239, 68, 68, 0.35)' : 'divider' }}>
                            <Stack direction="column" spacing={1.5}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }} flexWrap="wrap" useFlexGap>
                                    <Typography component="h2" variant="subtitle1" fontWeight={700}>
                                        {t('report.detail.urgentQuestion')}
                                    </Typography>
                                    {urgentState.urgent && <UrgentBadge votes={urgentState.votes} />}
                                </Stack>
                                <Typography variant="body2" color="text.secondary">
                                    {t('report.detail.urgentText', { votes: urgentState.votes })}
                                </Typography>
                                <Button
                                    variant={urgentState.confirmedByMe ? 'contained' : 'outlined'}
                                    color={urgentState.confirmedByMe ? 'success' : 'error'}
                                    onClick={toggleUrgent}
                                    disabled={urgentBusy}
                                    startIcon={urgentBusy ? <CircularProgress size={16} color="inherit" /> : <WhatshotIcon />}
                                    sx={{
                                        fontWeight: 800,
                                        borderRadius: '12px',
                                        px: 3,
                                        py: 1.25,
                                        whiteSpace: 'nowrap',
                                        textTransform: 'none',
                                        alignSelf: 'flex-start',
                                    }}
                                >
                                    {urgentState.confirmedByMe ? t('report.detail.urgentConfirmed') : t('report.detail.urgentConfirm')}
                                </Button>
                            </Stack>
                            {!user && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                                    {t('report.detail.urgentLogin')}
                                </Typography>
                            )}
                        </Paper>

                        {/* Panel zarządzania urzędu — tylko ADMIN/MODERATOR */}
                        {(user?.role === 'admin' || user?.role === 'moderator') && (
                            <AdminControlPanel
                                complaint={report}
                                onChanged={() => window.location.reload()}
                            />
                        )}

                        {/* Mini-mapa z lokalizacją */}
                        <Paper id="mapa" className="ao-anchor" sx={{ overflow: 'hidden' }}>
                            <Box sx={{ px: 2, pt: 2 }}>
                                <Typography component="h2" variant="subtitle2" fontWeight={700}>
                                    {t('report.detail.location')}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {report.address?.street ? `${report.address.street} ${report.address.houseNumber || ''}`.trim() : (report.address?.displayName || 'Brak adresu')} ({report.address?.latitude?.toFixed(5) ?? report.lat?.toFixed(5)}, {report.address?.longitude?.toFixed(5) ?? report.lng?.toFixed(5)})
                                </Typography>
                            </Box>
                            <Box sx={{ height: 220, mt: 1 }}>
                                <MapContainer
                                    // awaryjnie centrum Wrocławia, gdyby adres był niekompletny
                                    center={[report.address?.latitude ?? report.lat ?? WROCLAW_CENTER[0], report.address?.longitude ?? report.lng ?? WROCLAW_CENTER[1]]}
                                    zoom={16}
                                    style={{ height: '100%', width: '100%' }}
                                    scrollWheelZoom={false}

                                    maxZoom={MAP_CONTAINER_MAX_ZOOM}>
                                    <PortalTileLayer />
                                    <Marker
                                        position={[report.address?.latitude ?? report.lat ?? WROCLAW_CENTER[0], report.address?.longitude ?? report.lng ?? WROCLAW_CENTER[1]]}
                                        icon={createColoredIcon(STATUS_COLORS[report.status] || '#757575')}
                                        // Доступное имя маркера для клавиатуры и скринридера (axe: aria-command-name)
                                        title={report.title}
                                    />
                                </MapContainer>
                            </Box>
                        </Paper>

                        {/* Historia statusów — WF-16 + WF-28 */}
                        <Paper id="historia" className="ao-anchor" sx={{ p: 2.5 }}>
                            <Typography component="h2" variant="subtitle2" fontWeight={700} gutterBottom>
                                {t('report.detail.history')}
                            </Typography>
                            <Timeline sx={{ p: 0, m: 0, [`& .MuiTimelineItem-root:before`]: { flex: 0.2 } }}>
                                {history.map((h, i) => (
                                    <TimelineItem key={i}>
                                        <TimelineOppositeContent sx={{ py: 1.5, display: { xs: 'none', sm: 'block' } }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {h.at}
                                            </Typography>
                                        </TimelineOppositeContent>
                                        <TimelineSeparator>
                                            <TimelineDot sx={{ bgcolor: STATUS_COLORS[h.status] }}>
                                                {statusIcon(h.status)}
                                            </TimelineDot>
                                            {i < history.length - 1 && <TimelineConnector />}
                                        </TimelineSeparator>
                                        <TimelineContent sx={{ py: 1.5 }}>
                                            <Typography variant="body2" fontWeight={600}>
                                                {tStatus(h.status)}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                {h.comment}
                                            </Typography>
                                            {h.status === 'ARCHIVED' && h.source && h.source.includes('@') && (
                                                <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5, fontWeight: 500 }}>
                                                    {t('report.detail.historyAppeal', { email: h.source })}
                                                </Typography>
                                            )}
                                        </TimelineContent>
                                    </TimelineItem>
                                ))}
                            </Timeline>
                        </Paper>
                    </Stack>
                </Box>
            </Container>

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

export default ReportDetailPage;
