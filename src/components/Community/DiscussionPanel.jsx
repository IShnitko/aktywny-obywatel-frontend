// DiscussionPanel.jsx — publiczna dyskusja zgłoszenia (WF-42…WF-51).
// Pin tylko dla organizatora aktywnej inicjatywy / moderatora, przyciski akcji
// wg uprawnień, Enter = wyślij (Shift+Enter = nowa linia), zgłoszenie naruszenia
// przez modal + toast (bez window.prompt). Odpowiedzi: cytat nad polem wpisu,
// wyróżnienie odpowiedzi do mnie (turkusowa belka) i powiadomienia
// (NotificationContext) z deep-linkiem #wiadomosc-<id>.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, IconButton, MenuItem, Paper, Radio, RadioGroup,
  Stack, TextField, Typography, CircularProgress, Tooltip, Avatar,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import ReplyOutlinedIcon from '@mui/icons-material/ReplyOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { communityService } from '../../services/communityService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Common/ToastProvider';
import { useNotifications } from '../../context/NotificationContext';
import { connectDiscussion, subscribeToComplaint, disconnectDiscussion } from '../../services/websocketService';

const PAGE_SIZE_FALLBACK_MS = 10000; // odpytanie, gdy WebSocket niedostępny (WF-44, WNF-24)

const REPORT_REASONS = [
  { value: 'SPAM', label: 'Spam lub reklama' },
  { value: 'OBRAZLIWE', label: 'Obraźliwa treść / mowa nienawiści' },
  { value: 'NIE_NA_TEMAT', label: 'Nie na temat dyskusji' },
  { value: 'INNE', label: 'Inne naruszenie' },
];

export default function DiscussionPanel({ complaintId }) {
  const { user } = useAuth();
  const showToast = useToast();
  const { notifyReply } = useNotifications();
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [guestCount, setGuestCount] = useState(null);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null); // {id, content}
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [highlightId, setHighlightId] = useState(null); // deep-link z powiadomienia
  // Uprawnienia do pinowania: organizator aktywnej inicjatywy lub moderator/admin
  const [canPin, setCanPin] = useState(false);
  const [reportModal, setReportModal] = useState(null); // {messageId}
  const [reportReason, setReportReason] = useState('SPAM');
  const [reportComment, setReportComment] = useState('');
  const [reportSending, setReportSending] = useState(false);
  // Moderacja: modalka blokady autora (WF-78)
  const [banModal, setBanModal] = useState(null); // {authorId, authorName}
  const [banDuration, setBanDuration] = useState('24h');
  const [banReason, setBanReason] = useState('');
  const [banBusy, setBanBusy] = useState(false);
  const stompRef = useRef(null);

  const isAdmin = user?.role === 'admin' || user?.role === 'moderator';

  const loadLatest = useCallback(async () => {
    try {
      const page = await communityService.getMessages(complaintId);
      setMessages(page.messages);
      setNextCursor(page.nextCursor);
      setGuestCount(page.guestCount);
    } catch (err) {
      setError('Nie udało się pobrać dyskusji');
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  // Czy bieżący użytkownik organizuje aktywną inicjatywę tego zgłoszenia?
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setCanPin(false);
      return undefined;
    }
    (async () => {
      try {
        const initiatives = await communityService.getInitiatives(complaintId);
        const active = initiatives.find((i) => ['PROPONOWANA', 'ZBIERANIE_UCZESTNIKOW', 'POTWIERDZONA', 'W_TRAKCIE', 'OCZEKUJE_NA_WERYFIKACJE'].includes(i.state));
        if (!active) {
          if (!cancelled) setCanPin(isAdmin);
          return;
        }
        const mine = await communityService.getMyInitiatives();
        if (!cancelled) setCanPin(Boolean(mine.organized?.some((i) => i.id === active.id)) || isAdmin);
      } catch {
        if (!cancelled) setCanPin(isAdmin);
      }
    })();
    return () => { cancelled = true; };
  }, [complaintId, user, isAdmin]);

  useEffect(() => { loadLatest(); }, [loadLatest]);

  // --------------------------------------------------------------------------
  // Wykrywanie odpowiedzi na MOJE wiadomości → powiadomienia.
  // replyToId → wiadomość autorstwa user.id, albo @Imię na początku treści.
  // notifyReply deduplikuje po id wiadomości (poll + WebSocket nie dublują).
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user || messages.length === 0) return;
    const byId = new Map(messages.map((m) => [m.id, m]));
    const myNamePrefix = `@${(user.firstName || user.email || '').toLowerCase()}`;
    messages.forEach((m) => {
      if (m.type !== 'USER' || m.deleted || m.authorId === user.id) return;
      const target = m.replyToId ? byId.get(m.replyToId) : null;
      const isReplyToMe = (target && target.authorId === user.id)
        || (m.content || '').toLowerCase().startsWith(myNamePrefix);
      if (isReplyToMe) notifyReply(m);
    });
  }, [messages, user, notifyReply]);

  // Deep-link z powiadomienia: /zgloszenie/:id#wiadomosc-<id> → scroll + highlight
  useEffect(() => {
    const match = (location.hash || '').match(/wiadomosc-(\d+)/);
    if (match) setHighlightId(Number(match[1]));
  }, [location.hash]);

  // Podświetlenie wygasa po 4 s
  useEffect(() => {
    if (!highlightId) return undefined;
    const timer = setTimeout(() => setHighlightId(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightId]);

  // Scroll do wiadomości po załadowaniu listy
  useEffect(() => {
    if (!highlightId || loading || messages.length === 0) return;
    const el = document.getElementById(`wiadomosc-${highlightId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightId, loading, messages.length]);

  // WebSocket na żywo + odpytanie zastępcze co 10 s (WF-44, WNF-24)
  useEffect(() => {
    if (!user) return undefined;
    const applyMessage = (message) => {
      setMessages((current) => {
        const index = current.findIndex((m) => m.id === message.id);
        if (index >= 0) {
          const copy = [...current];
          copy[index] = message;
          return copy;
        }
        return [...current, message];
      });
    };

    const client = connectDiscussion();
    client.onConnect = () => {
      subscribeToComplaint(client, complaintId, applyMessage);
    };
    stompRef.current = client;

    const poll = setInterval(loadLatest, PAGE_SIZE_FALLBACK_MS);
    return () => {
      clearInterval(poll);
      disconnectDiscussion(stompRef.current);
    };
  }, [complaintId, user, loadLatest]);

  const send = async () => {
    if (!draft.trim()) return;
    setError(null);
    try {
      if (editing) {
        await communityService.editMessage(complaintId, editing.id, draft);
        setEditing(null);
      } else {
        await communityService.postMessage(complaintId, draft, replyTo?.id ?? null);
        setReplyTo(null);
      }
      setDraft('');
      await loadLatest();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się wysłać wiadomości');
    }
  };

  // Enter = wyślij; Shift+Enter = nowa linia
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const remove = async (id) => {
    try {
      await communityService.deleteMessage(complaintId, id);
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, deleted: true, content: null } : m)));
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się usunąć wiadomości');
    }
  };

  const report = async () => {
    if (!reportModal) return;
    setReportSending(true);
    try {
      const fullReason = reportComment.trim()
        ? `${reportReason}: ${reportComment.trim()}`
        : reportReason;
      await communityService.reportMessage(complaintId, reportModal.messageId, fullReason);
      setReportModal(null);
      setReportComment('');
      setReportReason('SPAM');
      showToast({
        title: 'Dziękujemy',
        message: 'Wiadomość została zgłoszona do moderacji',
        severity: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Nie udało się zgłosić wiadomości',
        message: err.response?.data?.error ?? 'Spróbuj ponownie.',
        severity: 'error',
      });
    } finally {
      setReportSending(false);
    }
  };

  const togglePin = async (message) => {
    try {
      if (message.pinned) {
        await communityService.unpinMessage(complaintId, message.id);
      } else {
        await communityService.pinMessage(complaintId, message.id);
      }
      await loadLatest();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Nie udało się zmienić przypięcia');
    }
  };

  // ---------- Akcje moderatora na KAŻDEJ wiadomości (WF-76, WF-78) ----------
  const modHide = async (message) => {
    try {
      await communityService.hideMessage(message.id, `Ukryta przez moderatora (${user?.email ?? 'MOD'})`);
      await loadLatest();
      showToast({ title: 'Wiadomość ukryta', message: 'Treść zastąpiona informacją o ukryciu (WF-76).', severity: 'success' });
    } catch (err) {
      setError(err.response?.data?.message ?? 'Nie udało się ukryć wiadomości');
    }
  };

  const modShow = async (message) => {
    try {
      await communityService.showMessage(message.id, 'Przywrócona przez moderatora');
      await loadLatest();
      showToast({ title: 'Wiadomość przywrócona', message: 'Treść znów widoczna dla mieszkańców.', severity: 'success' });
    } catch (err) {
      setError(err.response?.data?.message ?? 'Nie udało się przywrócić wiadomości');
    }
  };

  const modRemove = async (message) => {
    try {
      await communityService.deleteMessage(complaintId, message.id);
      await loadLatest();
      showToast({ title: 'Wiadomość usunięta', message: 'Wiadomość została usunięta przez moderatora (WF-79).', severity: 'success' });
    } catch (err) {
      setError(err.response?.data?.message ?? 'Nie udało się usunąć wiadomości');
    }
  };

  const banAuthor = async () => {
    if (!banModal) return;
    setBanBusy(true);
    try {
      const until = banDuration === 'permanent'
        ? null
        : new Date(Date.now() + (banDuration === '24h' ? 24 : 24 * 7) * 3600 * 1000).toISOString();
      await communityService.banUser(banModal.authorId, until, banReason.trim() || 'Złamanie zasad dyskusji (WF-78)');
      showToast({
        title: 'Autor zablokowany',
        message: banDuration === 'permanent'
          ? `Konto ${banModal.authorName} zablokowane bezterminowo.`
          : `Konto ${banModal.authorName} zablokowane na ${banDuration === '24h' ? '24 godziny' : '7 dni'}.`,
        severity: 'success',
      });
      setBanModal(null);
      setBanReason('');
    } catch (err) {
      showToast({
        title: 'Nie udało się zablokować autora',
        message: err.response?.data?.message ?? 'Spróbuj ponownie.',
        severity: 'error',
      });
    } finally {
      setBanBusy(false);
    }
  };

  const startEdit = (message) => {
    setEditing(message);
    setDraft(message.content);
  };

  const loadOlder = async () => {
    if (!nextCursor) return;
    const page = await communityService.getMessages(complaintId, nextCursor);
    setMessages((current) => [...current, ...page.messages]);
    setNextCursor(page.nextCursor);
  };

  if (!user) {
    // Gość widzi jedynie liczbę wiadomości (WF-42)
    return (
      <Paper sx={{ p: 2.5, mb: 2 }}>
        <Typography component="h2" variant="subtitle1" fontWeight={700}>Dyskusja</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {guestCount ?? '…'} wiadomości. Treść dyskusji dostępna po zalogowaniu.
        </Typography>
      </Paper>
    );
  }

  const sorted = [...messages].sort((a, b) => (a.pinned === b.pinned ? a.id - b.id : a.pinned ? -1 : 1));
  const pinnedMessage = sorted.find((m) => m.pinned && !m.deleted);

  return (
    <Paper sx={{
      p: 2.5, mb: 2,
      borderRadius: 'var(--radius-card)',
      border: '1px solid rgba(15, 23, 42, 0.06)',
    }}>
      <Typography component="h2" variant="subtitle1" fontWeight={700} gutterBottom>Dyskusja</Typography>

      {/* ---------- Przypięta wiadomość — wyróżniona turkusowa plakietka ---------- */}
      {pinnedMessage && (
        <Box sx={{
          mb: 1.5,
          p: 1.5,
          borderRadius: 'var(--radius-md)',
          bgcolor: 'rgba(20, 184, 166, 0.10)',
          border: '1px solid rgba(20, 184, 166, 0.45)',
        }}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <PushPinIcon sx={{ fontSize: 17, color: 'var(--accent-turquoise-hover)', mt: 0.25 }} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--accent-turquoise-hover)', letterSpacing: '0.04em', display: 'block' }}>
                PRZYPNIĘTA WIADOMOŚĆ ORGANIZATORA
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                {pinnedMessage.content}
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mt: 0.5 }}>
                {pinnedMessage.authorName ?? 'System'} · {new Date(pinnedMessage.createdAt).toLocaleString('pl-PL')}
              </Typography>
            </Box>
            {canPin && (
              <Tooltip title="Odepnij wiadomość">
                <IconButton size="small" onClick={() => togglePin(pinnedMessage)}>
                  <PushPinOutlinedIcon fontSize="small" sx={{ transform: 'rotate(45deg)' }} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Box>
      )}

      {loading ? <CircularProgress size={24} /> : (
        <Stack spacing={1.5} sx={{ maxHeight: 420, overflowY: 'auto', pr: 1 }}>
          {sorted.map((message) => {
            const isOwn = user.id === message.authorId;
            const byId = new Map(sorted.map((m) => [m.id, m]));
            const repliedTo = message.replyToId ? byId.get(message.replyToId) : null;
            // Odpowiedź skierowana do mnie → turkusowa belka z lewej
            const isReplyToMe = Boolean(repliedTo && repliedTo.authorId === user.id);
            return (
              <Box
                key={message.id}
                id={`wiadomosc-${message.id}`}
                sx={{
                  pl: message.type === 'SYSTEM' ? 0 : 1,
                  borderRadius: 'var(--radius-md)',
                  transition: 'background 0.4s ease, box-shadow 0.4s ease',
                  ...(highlightId === message.id ? {
                    bgcolor: 'rgba(20, 184, 166, 0.14)',
                    boxShadow: '0 0 0 2px var(--accent-turquoise)',
                  } : {}),
                  ...(isReplyToMe && highlightId !== message.id ? {
                    borderLeft: '3px solid var(--accent-turquoise)',
                    pl: 1.25,
                  } : {}),
                  ...(message.pinned && pinnedMessage?.id === message.id
                    ? { opacity: 0.45, fontStyle: 'italic' } // duplicat przypiętej na dole listy przygaszony
                    : {}),
                }}
              >
                {message.pinned && pinnedMessage?.id !== message.id && (
                  <Chip size="small" icon={<PushPinIcon />} label="Przypięta wiadomość" sx={{ mb: 0.5 }} />
                )}
                {/* Cytat odpowiedzi w wiadomości */}
                {repliedTo && !message.deleted && (
                  <Box sx={{
                    mb: 0.75,
                    px: 1.25,
                    py: 0.5,
                    borderRadius: '10px',
                    bgcolor: 'rgba(15, 23, 42, 0.04)',
                    borderLeft: '3px solid rgba(15, 23, 42, 0.25)',
                    maxWidth: 520,
                  }}>
                    <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'var(--text-secondary)', fontWeight: 700 }}>
                      <ReplyOutlinedIcon sx={{ fontSize: 13, transform: 'scaleX(-1)' }} />
                      Odpowiedź do <strong>{repliedTo.authorName ?? 'System'}</strong>
                      {repliedTo.authorId === user.id && ' ( Ciebie )'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {repliedTo.content}
                    </Typography>
                  </Box>
                )}
                <Stack direction="row" alignItems="flex-start" spacing={1}>
                  {message.type !== 'SYSTEM' && (
                    <Avatar sx={{ width: 28, height: 28, bgcolor: 'var(--accent-soft)', color: 'var(--accent-turquoise-hover)', fontSize: 12, fontWeight: 800 }}>
                      {(message.authorName ?? 'U')[0]?.toUpperCase()}
                    </Avatar>
                  )}
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="caption" color={message.type === 'SYSTEM' ? 'primary.main' : 'text.secondary'}>
                      {message.authorName ?? 'System'}
                      {message.authorRole === 'ORGANIZER' && ' · organizator'}
                      {message.authorRole === 'MODERATOR' && ' · moderator'}
                      {message.authorRole === 'AUTHOR' && ' · autor zgłoszenia'}
                      {message.edited && ' (edytowana)'}
                      {' · '}
                      {new Date(message.createdAt).toLocaleString('pl-PL')}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: 'pre-wrap', fontStyle: message.deleted || message.hidden || message.type === 'SYSTEM' ? 'italic' : 'normal' }}
                      color={message.deleted || message.hidden ? 'text.disabled' : 'text.primary'}
                    >
                      {message.deleted ? 'wiadomość usunięta'
                        : message.hidden ? 'wiadomość ukryta przez moderatora (WF-76)'
                        : message.content}
                    </Typography>
                  </Box>

                  {/* ---------- Przyciski akcji ściśle wg uprawnień ---------- */}
                  {message.type === 'USER' && !message.deleted && (
                    <Box sx={{ flexShrink: 0 }}>
                      <Tooltip title="Odpowiedz">
                        <IconButton size="small" onClick={() => { setReplyTo(message); setDraft(`@${message.authorName} `); }}>
                          <ReplyOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {/* Edycja i usuwanie — tylko własne wiadomości */}
                      {isOwn && (
                        <>
                          <Tooltip title="Edytuj (do 15 minut)">
                            <IconButton size="small" onClick={() => startEdit(message)}><EditOutlinedIcon fontSize="small" /></IconButton>
                          </Tooltip>
                          <Tooltip title="Usuń">
                            <IconButton size="small" onClick={() => remove(message.id)}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton>
                          </Tooltip>
                        </>
                      )}
                      {/* Pin — tylko organizator aktywnej inicjatywy / moderator */}
                      {canPin && (
                        <Tooltip title={message.pinned ? 'Odepnij' : 'Przypnij'}>
                          <IconButton size="small" onClick={() => togglePin(message)}>
                            {message.pinned
                              ? <PushPinIcon fontSize="small" />
                              : <PushPinOutlinedIcon fontSize="small" sx={{ transform: 'rotate(45deg)' }} />}
                          </IconButton>
                        </Tooltip>
                      )}
                      {/* Panel moderatora/administratora (WF-76): ukryj/pokaż, usuń, zablokuj */}
                      {isAdmin && !isOwn && (
                        <>
                          <Tooltip title={message.hidden ? 'Pokaż treść (przywróć)' : 'Ukryj treść'}>
                            <IconButton size="small" onClick={() => (message.hidden ? modShow(message) : modHide(message))}>
                              {message.hidden
                                ? <VisibilityOutlinedIcon fontSize="small" />
                                : <VisibilityOffOutlinedIcon fontSize="small" />}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Usuń wiadomość (moderacja)">
                            <IconButton size="small" onClick={() => modRemove(message)}>
                              <DeleteOutlineOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Zablokuj autora">
                            <IconButton size="small" onClick={() => { setBanModal({ authorId: message.authorId, authorName: message.authorName }); setBanDuration('24h'); setBanReason(''); }}>
                              <BlockOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      {/* Zgłoś — tylko cudze wiadomości */}
                      {!isOwn && (
                        <Tooltip title="Zgłoś naruszenie">
                          <IconButton size="small" onClick={() => { setReportModal({ messageId: message.id }); setReportReason('SPAM'); setReportComment(''); }}>
                            <FlagOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  )}
                </Stack>
                <Divider sx={{ mt: 0.5 }} />
              </Box>
            );
          })}
          {nextCursor && (
            <Button size="small" onClick={loadOlder}>Wczytaj starsze wiadomości</Button>
          )}
        </Stack>
      )}

      {/* ---------- Płaska plakietka odpowiedzi nad polem wpisu ---------- */}
      {replyTo && (
        <Box sx={{
          mt: 1.5,
          px: 1.5, py: 1,
          borderRadius: '12px',
          bgcolor: 'rgba(20, 184, 166, 0.08)',
          border: '1px solid rgba(20, 184, 166, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}>
          <ReplyOutlinedIcon sx={{ fontSize: 16, color: 'var(--accent-turquoise-hover)', transform: 'scaleX(-1)', flexShrink: 0 }} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--accent-turquoise-hover)', display: 'block' }}>
              Odpowiadasz użytkownikowi {replyTo.authorName}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {replyTo.content}
            </Typography>
          </Box>
          <Tooltip title="Anuluj odpowiedź">
            <IconButton size="small" onClick={() => setReplyTo(null)} aria-label="Anuluj odpowiedź">
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}
      {editing && (
        <Chip size="small" color="info" label="Tryb edycji" onDelete={() => { setEditing(null); setDraft(''); }} sx={{ mt: 1, ml: 1 }} />
      )}

      <Stack direction="row" spacing={1} sx={{ mt: 2 }} alignItems="flex-end">
        <TextField
          fullWidth size="small" multiline maxRows={5} minRows={1}
          label="Napisz wiadomość (do 1000 znaków)"
          placeholder="Enter — wyślij, Shift+Enter — nowa linia"
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 1000))}
          onKeyDown={onKeyDown}
        />
        <IconButton color="primary" onClick={send} disabled={!draft.trim()} aria-label="Wyślij wiadomość">
          <SendIcon />
        </IconButton>
      </Stack>

      {error && <Typography variant="body2" color="error" sx={{ mt: 1 }}>{error}</Typography>}

      {/* ---------- Modal blokady autora (WF-78) — tylko moderator ---------- */}
      <Dialog open={Boolean(banModal)} onClose={() => setBanModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Zablokuj autora</DialogTitle>
        <DialogContent>
          {banModal && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Konto: <strong>{banModal.authorName}</strong>. Blokada zdejmuje możliwość pisania
              w dyskusjach, zgłaszania treści i głosowania (WF-78).
            </Typography>
          )}
          <RadioGroup value={banDuration} onChange={(e) => setBanDuration(e.target.value)}>
            <FormControlLabel value="24h" control={<Radio size="small" />} label="Na 24 godziny" />
            <FormControlLabel value="7d" control={<Radio size="small" />} label="Na 7 dni" />
            <FormControlLabel value="permanent" control={<Radio size="small" />} label="Bezterminowo" />
          </RadioGroup>
          <TextField
            fullWidth size="small" multiline minRows={2} sx={{ mt: 1 }}
            label="Powód blokady"
            value={banReason}
            onChange={(e) => setBanReason(e.target.value.slice(0, 300))}
          />
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setBanModal(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
          <Button variant="contained" color="error" onClick={banAuthor} disabled={banBusy}>
            {banBusy ? 'Blokuję…' : 'Zablokuj konto'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------- Modal zgłoszenia naruszenia (bez window.prompt) ---------- */}
      <Dialog open={!!reportModal} onClose={() => setReportModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Zgłoś naruszenie w wiadomości</DialogTitle>
        <DialogContent>
          <RadioGroup value={reportReason} onChange={(e) => setReportReason(e.target.value)} sx={{ mt: 1 }}>
            {REPORT_REASONS.map((r) => (
              <FormControlLabel key={r.value} value={r.value} control={<Radio size="small" />} label={r.label} />
            ))}
          </RadioGroup>
          <TextField
            fullWidth size="small" multiline minRows={2} sx={{ mt: 1 }}
            label="Komentarz (opcjonalny)"
            value={reportComment}
            onChange={(e) => setReportComment(e.target.value.slice(0, 500))}
          />
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setReportModal(null)} sx={{ textTransform: 'none' }}>Anuluj</Button>
          <Button variant="contained" onClick={report} disabled={reportSending}
            sx={{ bgcolor: 'var(--accent-turquoise)', fontWeight: 700, '&:hover': { bgcolor: 'var(--accent-turquoise-hover)' } }}>
            {reportSending ? 'Wysyłam…' : 'Wyślij zgłoszenie'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
