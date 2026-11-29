import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Skeleton, Chip } from '@mui/material';
import AddRoadIcon from '@mui/icons-material/AddRoad';
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined';
import ParkOutlinedIcon from '@mui/icons-material/ParkOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import LocalParkingOutlinedIcon from '@mui/icons-material/LocalParkingOutlined';
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined';
import ElectricBoltOutlinedIcon from '@mui/icons-material/ElectricBoltOutlined';
import CommuteOutlinedIcon from '@mui/icons-material/CommuteOutlined';
import TrainOutlinedIcon from '@mui/icons-material/TrainOutlined';
import RecyclingOutlinedIcon from '@mui/icons-material/RecyclingOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SectionHeading from '../SectionHeading';
import { complaintService } from '../../../services/complaintService';
import { categorySuggestionService } from '../../../services/categorySuggestionService';
import CategoryProposalModal from '../../Common/CategoryProposalModal';

const CATEGORY_ICONS = {
    roads: <AddRoadIcon />,
    cleaning: <DeleteOutlineOutlinedIcon />,
    greenery: <ParkOutlinedIcon />,
    water: <WaterDropOutlinedIcon />,
    parking: <LocalParkingOutlinedIcon />,
    animals: <PetsOutlinedIcon />,
    'power-outage': <ElectricBoltOutlinedIcon />,
    transport: <CommuteOutlinedIcon />,
    railway: <TrainOutlinedIcon />,
    'waste-burning': <RecyclingOutlinedIcon />,
};

const FALLBACK_COLORS = ['#14B8A6', '#0EA5E9', '#F59E0B', '#8B5CF6', '#F97316', '#10B981'];

// Sekcja 3: realne kategorie z bazy + pełny cykl proponowania nowej kategorii
// (modal z live fuzzy check → moderacja administratora).
const IdeaTopicsSection = () => {
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [localApproved, setLocalApproved] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        complaintService.getCategories()
            .then((data) => { if (!cancelled) setCategories(Array.isArray(data) ? data : []); })
            .catch(() => { if (!cancelled) setCategories([]); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        const sync = () => categorySuggestionService.getApproved().then(setLocalApproved);
        sync();
        return categorySuggestionService.subscribe(sync);
    }, []);

    // Kategoria domyślnego koloru — z bazy albo z palety portalu
    const colorOf = (c, i) => c.color && /^#/.test(c.color) ? c.color : FALLBACK_COLORS[i % FALLBACK_COLORS.length];
    const softOf = (color) => `${color}14`;

    return (
        <Box
            component="section"
            id="pomysly"
            className="ao-dot-pattern"
            sx={{
                bgcolor: 'var(--bg-secondary)',
                py: { xs: 10, md: 14 },
                overflow: 'hidden',
            }}
        >
            <Box sx={{ maxWidth: 'lg', mx: 'auto', px: { xs: 2.5, md: 4 } }}>
                <SectionHeading
                    eyebrow="MIASTO POMYSŁÓW"
                    title="Zaproponuj pomysł na rozwój miasta"
                    description="Poniżej znajdziesz wszystkie kategorie zgłoszeń z bazy portalu. Nie ma odpowiedniego tematu? Zaproponuj nową kategorię — trafi do moderacji administratora."
                    action={(
                        <Button
                            variant="contained"
                            startIcon={<AddCircleOutlineOutlinedIcon />}
                            onClick={() => setModalOpen(true)}
                            sx={{
                                bgcolor: 'var(--accent-turquoise)',
                                color: '#fff',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' },
                            }}
                        >
                            Zaproponuj nową kategorię
                        </Button>
                    )}
                />

                <Box
                    sx={{
                        display: 'flex',
                        gap: 2,
                        overflowX: 'auto',
                        pb: 2,
                        scrollSnapType: 'x proximity',
                        mx: { xs: -2.5, md: -4 },
                        px: { xs: 2.5, md: 4 },
                        '&::-webkit-scrollbar': { height: 6 },
                        '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(20, 184, 166, 0.4)', borderRadius: 999 },
                    }}
                >
                    {loading
                        ? Array.from({ length: 5 }).map((_, i) => (
                            <Skeleton key={i} variant="rounded" sx={{ flex: '0 0 auto', width: 240, height: 220, borderRadius: 'var(--radius-xl)' }} />
                        ))
                        : [
                            ...categories.map((c) => ({ ...c, isLocal: false })),
                            ...localApproved.map((c) => ({ id: c.id, label: c.name, topics: [], isLocal: true })),
                        ].map((topic, i) => {
                            const color = colorOf(topic, i);
                            const IconComp = CATEGORY_ICONS[topic.id] ?? CATEGORY_ICONS.greenery;
                            return (
                                <Box
                                    key={topic.id}
                                    onClick={() => navigate('/zgloszenia', { state: { categoryFilter: topic.id } })}
                                    sx={{
                                        flex: '0 0 auto',
                                        width: { xs: 230, sm: 250 },
                                        scrollSnapAlign: 'start',
                                        bgcolor: softOf(color),
                                        borderRadius: 'var(--radius-xl)',
                                        border: '1px solid rgba(15, 23, 42, 0.06)',
                                        p: 3,
                                        cursor: 'pointer',
                                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                        '&:hover': {
                                            transform: 'translateY(-6px)',
                                            boxShadow: 'var(--shadow-card-hover)',
                                            '& .topic-arrow': { transform: 'translateX(4px)', color },
                                        },
                                    }}
                                >
                                    <Box sx={{
                                        width: 56, height: 56,
                                        borderRadius: '16px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        bgcolor: '#FFFFFF',
                                        color,
                                        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)',
                                        mb: 2.5,
                                        '& svg': { fontSize: 30 },
                                    }}>
                                        {IconComp}
                                    </Box>
                                    <Typography sx={{
                                        fontWeight: 800,
                                        color: 'var(--text-primary)',
                                        fontSize: '1.05rem',
                                        lineHeight: 1.3,
                                        mb: 1,
                                    }}>
                                        {topic.label}
                                    </Typography>
                                    {topic.isLocal ? (
                                        <Chip size="small" label="Nowa kategoria (propozycja mieszkańców)" sx={{ bgcolor: 'rgba(20, 184, 166, 0.15)', color: 'var(--accent-turquoise-hover)', fontWeight: 700, fontSize: '0.65rem' }} />
                                    ) : (
                                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mb: 2.5, minHeight: 60 }}>
                                            {topic.topics?.length
                                                ? topic.topics.slice(0, 3).join(' · ')
                                                : 'Zgłoś problem z tej kategorii i sprawdź, jak działa portal.'}
                                        </Typography>
                                    )}
                                    <Box sx={{
                                        display: 'flex', alignItems: 'center', gap: 0.75,
                                        color, fontWeight: 700, fontSize: '0.85rem', whiteSpace: 'nowrap',
                                    }}>
                                        Zobacz zgłoszenia
                                        <ArrowForwardIcon className="topic-arrow" sx={{ fontSize: 18, transition: 'all 0.2s ease' }} />
                                    </Box>
                                </Box>
                            );
                        })}
                </Box>
            </Box>

            {/* Modal propozycji nowej kategorii z live fuzzy check */}
            <CategoryProposalModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                categories={categories}
            />
        </Box>
    );
};

export default IdeaTopicsSection;
