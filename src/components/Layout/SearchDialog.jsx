import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Dialog, DialogContent, TextField, InputAdornment, List, ListItemButton,
    ListItemText, ListItemIcon, Typography, Box, CircularProgress, Chip, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';
import { STATUS_COLORS, STATUS_LABELS } from '../../config/mapConfig';
import { complaintService } from '../../services/complaintService';

// Wyszukiwarka zgłoszeń w nagłówku — filtruje lokalnie wyniki z API
// i przechodzi do szczegółów zgłoszenia.
const SearchDialog = ({ open, onClose }) => {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open) return;
        const fetchReports = async () => {
            setLoading(true);
            try {
                const data = await complaintService.getAll(0, 50);
                setReports(data.content || []);
            } catch (error) {
                console.error('Search failed to load reports:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, [open]);

    // Zamknięcie dialogu czyści frazę wyszukiwania (bez setState w efekcie)
    const handleClose = () => {
        setQuery('');
        onClose();
    };

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return [];
        return reports.filter((r) => {
            const street = r.address?.street || r.address?.displayName || '';
            return (r.title || '').toLowerCase().includes(q) || street.toLowerCase().includes(q);
        }).slice(0, 8);
    }, [reports, query]);

    const openReport = (report) => {
        handleClose();
        navigate(`/zgloszenie/${report.id}`);
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            fullWidth
            maxWidth="sm"
            slotProps={{ paper: { sx: { borderRadius: 'var(--radius-card)', bgcolor: 'var(--surface-white)' } } }}
        >
            <DialogContent sx={{ p: 2 }}>
                <TextField
                    autoFocus
                    fullWidth
                    placeholder="Szukaj zgłoszenia lub adresu…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon sx={{ color: 'var(--accent-turquoise)' }} />
                                </InputAdornment>
                            ),
                            sx: { borderRadius: 'var(--radius-md)', bgcolor: 'var(--bg-primary)' },
                        },
                    }}
                />

                <Box sx={{ mt: 1.5 }}>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress size={28} sx={{ color: 'var(--accent-turquoise)' }} />
                        </Box>
                    ) : query.trim() === '' ? (
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', textAlign: 'center', py: 4 }}>
                            Wpisz tytuł zgłoszenia lub ulicę, aby wyszukać.
                        </Typography>
                    ) : results.length === 0 ? (
                        <Stack alignItems="center" spacing={1} sx={{ py: 4 }}>
                            <SearchOffOutlinedIcon sx={{ color: 'var(--text-secondary)', fontSize: 32 }} />
                            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                                Brak wyników dla „{query}”.
                            </Typography>
                        </Stack>
                    ) : (
                        <List dense>
                            {results.map((r) => (
                                <ListItemButton
                                    key={r.id}
                                    onClick={() => openReport(r)}
                                    sx={{ borderRadius: 'var(--radius-md)', mb: 0.5 }}
                                >
                                    <ListItemIcon sx={{ minWidth: 34 }}>
                                        <LocationOnOutlinedIcon sx={{ color: 'var(--accent-turquoise)', fontSize: 20 }} />
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={(
                                            <Typography variant="body2" fontWeight={700} sx={{ color: 'var(--text-primary)' }}>
                                                {r.title}
                                            </Typography>
                                        )}
                                        secondary={r.address?.street || r.address?.displayName || 'Brak adresu'}
                                    />
                                    <Chip
                                        label={STATUS_LABELS[r.status] ?? r.status}
                                        size="small"
                                        sx={{
                                            bgcolor: `${STATUS_COLORS[r.status] || '#757575'}1A`,
                                            color: STATUS_COLORS[r.status] || '#757575',
                                            fontWeight: 700,
                                            height: 22,
                                        }}
                                    />
                                </ListItemButton>
                            ))}
                        </List>
                    )}
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default SearchDialog;
