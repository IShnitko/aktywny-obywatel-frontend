import { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { discussionService } from '../../services/discussionService';
import { useAuth } from '../../context/AuthContext';

const DiscussionPanel = ({ complaintId }) => {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [connected, setConnected] = useState(false);
    const connectionRef = useRef(null);

    useEffect(() => {
        const connection = discussionService.connect(complaintId, {
            onOpen: () => setConnected(true),
            onClose: () => setConnected(false),
            onMessage: (message) => setMessages((prev) => [...prev, message].slice(-200)),
        });
        connectionRef.current = connection;
        return () => connection.close();
    }, [complaintId]);

    const author = user?.firstName?.trim() || 'Gość';

    const handleSubmit = (event) => {
        event.preventDefault();
        if (connectionRef.current?.send(author, text)) setText('');
    };

    return (
        <Paper sx={{ p: 2.5 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ flex: 1 }}>
                    Dyskusja
                </Typography>
                <Chip
                    size="small"
                    label={connected ? 'Połączono' : 'Rozłączono'}
                    color={connected ? 'success' : 'default'}
                />
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Wiadomości są widoczne na żywo dla osób przeglądających to zgłoszenie i nie są zapisywane.
            </Typography>
            <Box sx={{ maxHeight: 260, overflowY: 'auto', mb: 1.5 }} aria-live="polite">
                {messages.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                        Brak wiadomości.
                    </Typography>
                )}
                {messages.map((m, i) => (
                    <Box key={i} sx={{ mb: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                            {m.author} • {new Date(m.at).toLocaleTimeString('pl-PL')}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            {m.text}
                        </Typography>
                    </Box>
                ))}
            </Box>
            <Box component="form" onSubmit={handleSubmit}>
                <Stack direction="row" spacing={1}>
                    <TextField
                        size="small"
                        fullWidth
                        placeholder="Napisz wiadomość"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        slotProps={{ htmlInput: { maxLength: discussionService.MAX_TEXT_LENGTH, 'aria-label': 'Wiadomość' } }}
                    />
                    <Button type="submit" variant="contained" endIcon={<SendIcon />} disabled={!connected || !text.trim()}>
                        Wyślij
                    </Button>
                </Stack>
            </Box>
        </Paper>
    );
};

export default DiscussionPanel;
