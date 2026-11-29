import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
    Container, Box, Button, Typography, CircularProgress, AppBar, Toolbar, IconButton,
    MobileStepper, Paper,
} from '@mui/material';
import { visuallyHidden } from '../utils/a11y';
import CloseIcon from '@mui/icons-material/Close';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SendIcon from '@mui/icons-material/Send';
import toast from 'react-hot-toast';

import StepCategory from '../components/ReportForm/StepCategory';
import StepDetails from '../components/ReportForm/StepDetails';
import StepLocation from '../components/ReportForm/StepLocation';
import StepConfirm from '../components/ReportForm/StepConfirm';
import { complaintService } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';

const STEPS = ['Przedmiot wniosku', 'Opis i zdjęcia', 'Lokalizacja', 'Potwierdzenie'];

const INITIAL_FORM = {
    categoryId: '',     // Techniczne ID kategorii przekazywane do backendu (np. 'roads')
    categoryLabel: '',  // Czytelna etykieta wyświetlana na podsumowaniu (np. 'Drogi i ulice')
    title: '',          // Wybrany dokładny temat zgłoszenia (np. 'Dziury w drodze...')
    description: '',
    photos: [],
    urgent: false,      // Flaga pilności — realnie zapisywana w backendzie
    location: null,     // Tablica [lat, lng]
    addressDetails: null // Pełny obiekt adresowy z geokodera Nominatim
};

const NewReportPage = () => {
    const [activeStep, setActiveStep] = useState(0);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [uploadingAttachments, setUploadingAttachments] = useState(false);
    const navigate = useNavigate();
    const { state } = useLocation();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    // Kategoria wstępnie wybrana: najpierw ?category=… z URL (Szybkie zgłoszenia),
    // w drugiej kolejności state.prefilledCategory (stara ścieżka z chipów).
    const urlCategory = searchParams.get('category');
    useEffect(() => {
        const pre = urlCategory || state?.prefilledCategory;
        if (pre) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill kategorii z URL (?category=) to świadoma synchronizacja
            setFormData((prev) => ({ ...prev, categoryId: pre }));
        }
    }, [urlCategory, state?.prefilledCategory]);

    const updateForm = (changes) => {
        setFormData((prev) => ({ ...prev, ...changes }));
    };

    const canProceed = () => {
        if (activeStep === 0) return Boolean(formData.categoryId); // wybrana kategoria/temat
        if (activeStep === 1) return Boolean(formData.description && formData.description.trim()); // opis wymagany
        if (activeStep === 2) return Boolean(formData.location); // lokalizacja wymagana
        return true;
    };

    const handleNext = () => setActiveStep((s) => s + 1);
    const handleBack = () => {
        if (activeStep === 0) {
            navigate(-1);
        } else {
            setActiveStep((s) => s - 1);
        }
    };
    const handleSubmit = async () => {
        // Walidacja: opis, kategoria, FOTO i lokalizacja są obowiązkowe (tytuł opcjonalny)
        if (!formData.description || !formData.description.trim()) {
            toast.error('Opis zgłoszenia jest wymagany.');
            return;
        }
        if (!formData.categoryId) {
            toast.error('Wybierz kategorię zgłoszenia.');
            return;
        }
        if (!formData.location) {
            toast.error('Wskaż lokalizację na mapie.');
            return;
        }
        // OBOWIĄZKOWE ZDJĘCIE: bez dokumentacji problemu zgłoszenie nie przechodzi
        if (!formData.photos || formData.photos.length === 0) {
            toast.error('Dodanie zdjęcia dokumentującego problem jest obowiązkowe!');
            setActiveStep(1); // wróć do kroku „Opis i zdjęcia”
            return;
        }

        setSubmitting(true);
        try {
            const osm = formData.addressDetails;

            // Kategoria idzie do backendu bez zmian - klucze kategorii i reguł routingu
            // są spójne (np. 'roads' = 'roads').
            let backendCategory = formData.categoryId;

            // 3. Budujemy payload pod ComplaintRequestDto oraz AddressDto
            const complaintData = {
                title: formData.title?.trim() || null,
                category: backendCategory,
                description: formData.description.trim(),
                urgent: Boolean(formData.urgent),
                userId: user?.id ? Number(user.id) : (localStorage.getItem('userId') ? Number(localStorage.getItem('userId')) : 1),
                address: {
                    displayName: osm?.display_name || "Nieznany adres",
                    latitude: formData.location ? formData.location[0] : 51.107883,
                    longitude: formData.location ? formData.location[1] : 17.038538,
                    osmPlaceId: osm?.place_id ? Number(osm.place_id) : 0,
                    street: osm?.address?.road || "Nieznana ulica",
                    houseNumber: osm?.address?.house_number || "",
                    city: osm?.address?.city || osm?.address?.town || osm?.address?.village || "Wrocław",
                    postalCode: osm?.address?.postcode || "00-000",
                    country: osm?.address?.country || "Polska"
                }
            };

            const createdComplaint = await complaintService.create(complaintData);

            // 2. Jeśli użytkownik załączył pliki graficzne, wysyłamy je w pętli sekwencyjnie
            if (formData.photos && formData.photos.length > 0) {
                setUploadingAttachments(true);
                const uploadPromises = formData.photos.map(photo =>
                    complaintService.addAttachment(createdComplaint.id, photo)
                );
                await Promise.all(uploadPromises);
                setUploadingAttachments(false);
            }

            toast.success('Zgłoszenie zostało złożone!');
            navigate('/dashboard');
        } catch (error) {
            console.error('Błąd podczas składania zgłoszenia:', error);

            if (error.response && error.response.status === 400) {
                toast.error('Uzupełnij brakujące dane (np. dokładny adres).');
            } else {
                toast.error('Nie udało się złożyć zgłoszenia. Spróbuj ponownie.');
            }
        } finally {
            setSubmitting(false);
        }
    };
    const renderStep = () => {
        switch (activeStep) {
            case 0:
                return (
                    <StepCategory
                        value={formData.title}
                        // Podświetlenie kategorii z Szybkich zgłoszeń (?category=…)
                        initialCategoryId={formData.categoryId}
                        onChange={(title) => updateForm({ title })}
                        // Zapisujemy techniczny slug do bazy oraz etykietę dla widoku podsumowania
                        onCategoryChange={(categoryId, categoryLabel) => updateForm({ categoryId, categoryLabel })}
                    />
                );
            case 1:
                return (
                    <StepDetails
                        description={formData.description}
                        photos={formData.photos}
                        urgent={formData.urgent}
                        onChange={updateForm}
                    />
                );
            case 2:
                return (
                    <StepLocation
                        location={formData.location}
                        // Odbieramy punkt oraz pełne metadane adresowe z OpenStreetMap
                        onChange={(location, addressDetails) => updateForm({ location, addressDetails })}
                    />
                );
            case 3:
                return <StepConfirm formData={formData} />;
            default:
                return null;
        }
    };

    const isLast = activeStep === STEPS.length - 1;

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
            {/* Nagłówek wizualnie ukryty — jedyne h1 formularza (struktura WCAG) */}
            <Typography component="h1" sx={visuallyHidden}>Nowe zgłoszenie</Typography>
            <AppBar position="sticky" color="inherit" elevation={0}>
                <Toolbar sx={{ minHeight: 56 }}>
                    <IconButton edge="start" onClick={() => navigate(-1)} aria-label="Zamknij">
                        <CloseIcon />
                    </IconButton>
                    <Typography
                        component="h2"
                        variant="subtitle1"
                        fontWeight={600}
                        sx={{ flex: 1, textAlign: 'center' }}
                    >
                        {STEPS[activeStep]}
                    </Typography>
                    <IconButton edge="end" aria-label="Pomoc">
                        <HelpOutlineIcon />
                    </IconButton>
                </Toolbar>
                <MobileStepper
                    variant="progress"
                    steps={STEPS.length}
                    position="static"
                    activeStep={activeStep}
                    slotProps={{ progress: { 'aria-label': 'Postęp wypełniania zgłoszenia' } }}
                    sx={{
                        bgcolor: 'transparent',
                        p: 0,
                        '& .MuiLinearProgress-root': { width: '100%', height: 3, borderRadius: 0 },
                    }}
                    backButton={null}
                    nextButton={null}
                />
            </AppBar>

            <Container maxWidth="md" sx={{ flexGrow: 1, py: 3 }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 2, sm: 3 },
                        bgcolor: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    {renderStep()}
                </Paper>
            </Container>

            <Box
                sx={{
                    position: 'sticky',
                    bottom: 0,
                    bgcolor: 'background.paper',
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    p: 2,
                    display: 'flex',
                    gap: 1,
                    zIndex: 1100
                }}
            >
                <Button
                    onClick={handleBack}
                    startIcon={<ArrowBackIcon />}
                    sx={{ flex: activeStep === 0 ? 0 : 1 }}
                >
                    {activeStep === 0 ? 'Anuluj' : 'Wstecz'}
                </Button>

                {!isLast ? (
                    <Button
                        variant="contained"
                        endIcon={<ArrowForwardIcon />}
                        onClick={handleNext}
                        disabled={!canProceed()}
                        sx={{ flex: 2 }}
                    >
                        Dalej
                    </Button>
                ) : (
                    <Button
                        variant="contained"
                        color="primary"
                        endIcon={
                            submitting || uploadingAttachments ? <CircularProgress size={16} color="inherit" /> : <SendIcon />
                        }
                        onClick={handleSubmit}
                        // Bez obowiązkowego zdjęcia zgłoszenie nie zostanie wysłane
                        disabled={submitting || uploadingAttachments || !formData.location || !formData.photos?.length}
                        sx={{ flex: 2 }}
                    >
                        {submitting || uploadingAttachments ? 'Wysyłanie...' : 'Złóż zgłoszenie'}
                    </Button>
                )}
            </Box>
        </Box>
    );
};

export default NewReportPage;