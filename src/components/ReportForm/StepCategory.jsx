import { useMemo, useState, useEffect, useRef } from 'react';
import Fuse from 'fuse.js';
import {
    Box, TextField, InputAdornment, Tabs, Tab, List, ListItemButton,
    Typography, Stack, CircularProgress, Chip, Tooltip, Collapse, alpha, IconButton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { complaintService } from '../../services/complaintService';
import { CATEGORIES } from '../../config/reportCategories';
import { getCategoryIcon } from '../../config/categoryIcons';

// Funkcja pomocnicza, która przerabia płaskie CATEGORIES na grupy z tematami (awaryjne dane lokalne)
function fallbackToLocalCategories() {
    return CATEGORIES.map(cat => {
        let topics = [`Inne zgłoszenie w kategorii: ${cat.label}`];

        if (cat.id === 'roads') {
            topics = [
                'Dziury w drodze, jezdni lub chodniku miejskim',
                'Uszkodzona ławka na przystanku',
                'Niedziałająca sygnalizacja świetlna',
            ];
        } else if (cat.id === 'cleaning') {
            topics = [
                'Zniszczone lub przepełnione kosze na śmieci',
                'Nielegalne wysypisko śmieci',
                'Bałagan na przystanku lub skwerze',
            ];
        } else if (cat.id === 'parking') {
            topics = [
                'Porzucony pojazd (wrak)',
                'Niepoprawne parkowanie (zastawianie chodników, parkowanie przy przejściach/skrzyżowaniach)',
                'Parkowanie na zieleni miejskiej',
            ];
        }

        return { id: cat.id, label: cat.label, color: cat.color, topics };
    });
}

const POPULAR_TOPICS = [
    'Dziury w drodze, jezdni lub chodniku miejskim',
    'Zniszczone lub przepełnione kosze na śmieci',
    'Niepoprawne parkowanie (zastawianie chodników, parkowanie przy przejściach/skrzyżowaniach)',
    'Problem z oświetleniem ulicznym',
    'Uszkodzona ławka na przystanku',
];

const highlightText = (text, query) => {
    if (!query || !query.trim()) return text;
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${safeQuery})`, 'gi'));
    return parts.map((part, index) =>
        part.toLowerCase() === query.toLowerCase() ? <strong key={index}>{part}</strong> : part
    );
};

const renderTopic = (topicString, search = '') => {
    const isUrgent = topicString.toUpperCase().includes('PILNE');
    const match = topicString.match(/^(.*?)\s*\((.*?)\)$/);

    if (isUrgent) {
        if (match) {
            const title = match[1];
            const content = match[2];
            const phoneMatch = content.match(/(\d{3,})/);
            const phoneNumber = phoneMatch ? phoneMatch[1] : '112';
            return (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'error.main' }}>
                        {highlightText(title, search)}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                        <a href={`tel:${phoneNumber}`} onClick={(e) => e.stopPropagation()} style={{ color: '#d32f2f', textDecoration: 'underline' }}>
                            {highlightText(content, search)}
                        </a>
                    </Typography>
                </Box>
            );
        }
        return (
            <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'error.main' }}>
                {highlightText(topicString, search)}
            </Typography>
        );
    }

    if (match) {
        const title = match[1];
        const content = match[2];
        const isDepartment = /^[A-ZŚĆŹŻ][A-Za-z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ /]*$/.test(content);
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <Typography sx={{ fontSize: '0.9rem' }}>{highlightText(title, search)}</Typography>
                <Box>
                    {isDepartment ? (
                        <Chip label={highlightText(content, search)} size="small" variant="outlined" color="primary"
                            sx={{ fontSize: '0.7rem', height: 20 }} />
                    ) : (
                        <Typography variant="caption" color="text.secondary">
                            ({highlightText(content, search)})
                        </Typography>
                    )}
                </Box>
            </Box>
        );
    }
    return highlightText(topicString, search);
};

/**
 * Krok 1 formularza — SIATKA KAFELKÓW kategorii z wbudowanymi rozwijanymi
 * menu tematów (dropdown/accordion w kafelku) i tematycznymi ikonami Lucide.
 * `initialCategoryId` podświetla i otwiera kafel kategorii (Szybkie zgłoszenia).
 */
const StepCategory = ({ value, onChange, onCategoryChange, initialCategoryId }) => {
    const [tab, setTab] = useState(0);
    const [search, setSearch] = useState('');
    const [topicGroups, setTopicGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openGroups, setOpenGroups] = useState({});
    const [popular, setPopular] = useState(POPULAR_TOPICS);
    const tileRefs = useRef({});

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            try {
                const [data, popularData] = await Promise.all([
                    complaintService.getCategories(),
                    complaintService.getPopularTopics(5).catch(() => POPULAR_TOPICS),
                ]);
                if (!isMounted) return;
                if (popularData && popularData.length > 0) setPopular(popularData);

                const groups = data && data.length > 0 ? data : fallbackToLocalCategories();
                setTopicGroups(groups);
                setLoading(false);
            } catch (err) {
                console.error('Błąd sieci backendu. Uruchamiam lokalny backup awaryjny.', err);
                if (isMounted) {
                    setTopicGroups(fallbackToLocalCategories());
                    setLoading(false);
                }
            }
        };
        fetchData();
        return () => { isMounted = false; };
    }, []);

    // Prewybrana kategoria (Szybkie zgłoszenia / ?category=…) — otwórz i podświetl kafel
    useEffect(() => {
        if (!initialCategoryId || topicGroups.length === 0) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- podświetlenie kategorii z URL to świadoma synchronizacja
        setOpenGroups((prev) => ({ ...prev, [initialCategoryId]: true }));
        // delikatny scroll do kafelka po montowaniu
        const timer = setTimeout(() => {
            tileRefs.current?.[initialCategoryId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 250);
        return () => clearTimeout(timer);
    }, [initialCategoryId, topicGroups]);

    const toggleGroup = (id) => {
        setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleTopicSelect = (topic, categoryId) => {
        onChange(topic);
        if (onCategoryChange) {
            const backendCat = topicGroups.find(c => c.id === categoryId);
            const localCat = CATEGORIES.find(c => c.id === categoryId);
            const categoryLabel = backendCat?.label || localCat?.label || 'Pozostałe zgłoszenia';
            onCategoryChange(categoryId, categoryLabel);
        }
    };

    const searchResults = useMemo(() => {
        if (!search.trim()) {
            return { exactGroups: topicGroups, suggestions: [] };
        }
        const q = search.toLowerCase();
        const exactGroups = topicGroups
            .map((g) => ({ ...g, topics: g.topics.filter((t) => t.toLowerCase().includes(q)) }))
            .filter((g) => g.topics.length > 0);
        if (exactGroups.length > 0) {
            return { exactGroups, suggestions: [] };
        }
        const allTopics = topicGroups.flatMap(g => g.topics.map(t => ({ topic: t, categoryId: g.id })));
        const fuse = new Fuse(allTopics, { keys: ['topic'], threshold: 0.4, distance: 100 });
        const suggestions = fuse.search(search).slice(0, 5).map(r => r.item);
        return { exactGroups: [], suggestions };
    }, [search, topicGroups]);

    const filteredPopular = useMemo(() => {
        if (!search.trim()) return popular;
        const q = search.toLowerCase();
        return popular.filter((t) => t.toLowerCase().includes(q));
    }, [search, popular]);

    const validatedPopular = useMemo(() => {
        const allTopics = topicGroups.flatMap(g => g.topics);
        return filteredPopular.filter(p => allTopics.includes(p));
    }, [filteredPopular, topicGroups]);

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
            </Box>
        );
    }

    // Czy kategoria pasuje do wyszukiwania po nazwie (bez tematów)
    const groupLabelMatches = (group) => !search.trim() || group.label.toLowerCase().includes(search.toLowerCase());

    return (
        <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
                Wyszukaj lub wybierz temat zgłoszenia dla Wrocławia
            </Typography>

            <TextField
                placeholder="Wyszukaj temat zgłoszenia"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                fullWidth
                size="medium"
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon color="action" />
                        </InputAdornment>
                    ),
                }}
            />

            <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="fullWidth"
                sx={{
                    '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minHeight: 44 },
                    '& .MuiTabs-indicator': { display: 'none' },
                    bgcolor: 'background.default',
                    borderRadius: 2,
                    p: 0.5,
                    '& .Mui-selected': { bgcolor: 'primary.main', color: 'white !important', borderRadius: 1.5 },
                }}
            >
                <Tab label="Kategorie" />
                <Tab label="Najczęstsze zgłoszenia" />
            </Tabs>

            {tab === 0 && (
                <Box>
                    {searchResults.exactGroups.length > 0 ? (
                        // ===== SIATKA KAFELKÓW KATEGORII =====
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
                            gap: 1.5,
                        }}>
                            {searchResults.exactGroups.map((group) => {
                                const { Icon, color } = getCategoryIcon(group.id);
                                const isOpen = !!openGroups[group.id];
                                const isPreselected = initialCategoryId === group.id;
                                const labelMatch = groupLabelMatches(group);
                                const visibleTopics = search.trim()
                                    ? group.topics
                                    : group.topics;
                                return (
                                    <Box
                                        key={group.id}
                                        ref={(el) => { tileRefs.current[group.id] = el; }}
                                        sx={{
                                            gridColumn: '1 / -1',
                                            borderRadius: '16px',
                                            border: '1.5px solid',
                                            borderColor: isOpen || isPreselected ? color : alpha('#0F172A', 0.08),
                                            bgcolor: '#fff',
                                            overflow: 'hidden',
                                            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                                            boxShadow: isOpen
                                                ? `0 10px 30px -12px ${alpha(color, 0.45)}`
                                                : 'var(--shadow-card)',
                                            ...(isOpen || isPreselected ? { boxShadow: `0 10px 30px -12px ${alpha(color, 0.45)}` } : {}),
                                        }}
                                    >
                                        {/* Nagłówek kafelka — klik rozwija menu tematów */}
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            spacing={1.25}
                                            onClick={() => toggleGroup(group.id)}
                                            sx={{
                                                p: 1.5,
                                                cursor: 'pointer',
                                                userSelect: 'none',
                                                '&:hover': { bgcolor: alpha(color, 0.05) },
                                                transition: 'background-color 0.15s ease',
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    width: 46, height: 46, borderRadius: '13px', flexShrink: 0,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    bgcolor: alpha(color, 0.13),
                                                    color,
                                                }}
                                            >
                                                <Icon size={24} strokeWidth={2.1} />
                                            </Box>
                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Typography sx={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                                                    {labelMatch ? highlightText(group.label, search) : group.label}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {group.topics.length} {group.topics.length === 1 ? 'temat' : 'tematów'}
                                                    {isPreselected && (
                                                        <Chip size="small" label="Wybrana" sx={{
                                                            ml: 1, height: 18, fontSize: '0.6rem', fontWeight: 800,
                                                            bgcolor: alpha(color, 0.15), color,
                                                        }} />
                                                    )}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ color: isOpen ? color : 'text.disabled', display: 'flex', flexShrink: 0 }}>
                                                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                            </Box>
                                        </Stack>

                                        {/* Rozwijane menu tematów (dropdown w kafelku) */}
                                        <Collapse in={isOpen}>
                                            <List disablePadding sx={{ borderTop: '1px solid', borderColor: alpha('#0F172A', 0.06) }}>
                                                {visibleTopics.map((topic) => (
                                                    <ListItemButton
                                                        key={topic}
                                                        selected={value === topic}
                                                        onClick={() => handleTopicSelect(topic, group.id)}
                                                        sx={{
                                                            py: 1.25,
                                                            px: 2,
                                                            pl: { xs: 2, sm: 2.5 },
                                                            borderBottom: '1px solid',
                                                            borderColor: alpha('#0F172A', 0.05),
                                                            '&:last-child': { borderBottom: 'none' },
                                                            '&.Mui-selected': {
                                                                bgcolor: alpha(color, 0.08),
                                                                borderRight: `4px solid ${color}`,
                                                            },
                                                        }}
                                                    >
                                                        <Box component="span" sx={{ width: '100%' }}>
                                                            {renderTopic(topic, search)}
                                                        </Box>
                                                        {group.disclaimer && (
                                                            <Tooltip title={group.disclaimer} placement="top" arrow>
                                                                <Chip
                                                                    size="small"
                                                                    icon={<InfoOutlinedIcon sx={{ fontSize: '0.8rem !important' }} />}
                                                                    label="Uwaga"
                                                                    onClick={(e) => { e.stopPropagation(); alert(group.disclaimer); }}
                                                                    sx={{ ml: 1, height: 22, flexShrink: 0, fontWeight: 700 }}
                                                                />
                                                            </Tooltip>
                                                        )}
                                                    </ListItemButton>
                                                ))}
                                            </List>
                                        </Collapse>
                                    </Box>
                                );
                            })}
                        </Box>
                    ) : searchResults.suggestions?.length > 0 ? (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1, px: 2, fontWeight: 500, color: 'primary.main' }}>
                                Brak dokładnych wyników. Być może szukałeś:
                            </Typography>
                            <List disablePadding>
                                {searchResults.suggestions.map((item) => (
                                    <ListItemButton
                                        key={item.topic}
                                        selected={value === item.topic}
                                        onClick={() => handleTopicSelect(item.topic, item.categoryId)}
                                        sx={{ py: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&.Mui-selected': { bgcolor: 'rgba(91,95,237,0.08)' } }}
                                    >
                                        <Box component="span" sx={{ width: '100%' }}>
                                            {renderTopic(item.topic, search)}
                                        </Box>
                                    </ListItemButton>
                                ))}
                            </List>
                        </Box>
                    ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                            Brak tematów pasujących do wyszukiwania.
                        </Typography>
                    )}
                </Box>
            )}

            {tab === 1 && (
                <List disablePadding>
                    {validatedPopular.map((topic) => {
                        const owner = topicGroups.find((g) => g.topics?.includes(topic));
                        const detectedId = owner?.id || 'other';
                        return (
                            <ListItemButton
                                key={topic}
                                selected={value === topic}
                                onClick={() => handleTopicSelect(topic, detectedId)}
                                sx={{
                                    py: 1.5,
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    '&.Mui-selected': { bgcolor: 'rgba(91,95,237,0.08)' },
                                }}
                            >
                                <Box component="span" sx={{ width: '100%' }}>
                                    {renderTopic(topic, search)}
                                </Box>
                                {owner?.disclaimer && (
                                    <Tooltip title={owner.disclaimer} placement="top" arrow>
                                        <IconButton size="small" edge="end" onClick={(e) => { e.stopPropagation(); alert(owner.disclaimer); }}>
                                            <InfoOutlinedIcon fontSize="small" color="action" />
                                        </IconButton>
                                    </Tooltip>
                                )}
                            </ListItemButton>
                        );
                    })}
                </List>
            )}
        </Stack>
    );
};

export default StepCategory;
