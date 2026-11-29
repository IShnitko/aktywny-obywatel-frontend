// NotificationContext.jsx — powiadomienia użytkownika + KOLEJKA MODERACJI.
// 1) Odpowiedzi w dyskusjach: DiscussionPanel wykrywa odpowiedzi (replyToId →
//    wiadomość autora / @Imię) i rejestruje je tutaj (deep-link #wiadomosc-<id>).
// 2) Dla kont ADMIN/MODERATOR: odpytujemy /api/moderation/queue (co 30 s) i
//    generujemy alerty "Zgłoszono naruszenie…" — klik prowadzi do zakładki
//    „Zgłoszone wiadomości” w panelu administracyjnym. Nowe zgłoszenia (nie-
//    widziane wcześniej) podbijają czerwony licznik w dzwonku i nawigacji.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { complaintService } from '../services/complaintService';
import { communityService } from '../services/communityService';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

const MAX_NOTIFICATIONS = 50;
const MODERATION_POLL_MS = 30000;
const storageKey = (userId) => `ao_notifications_${userId ?? 'guest'}`;
const seenReportsKey = (userId) => `ao_seen_reports_${userId ?? 'guest'}`;

const loadFromStorage = (userId) => {
    try {
        const raw = localStorage.getItem(storageKey(userId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const loadSeenReports = (userId) => {
    try {
        const raw = localStorage.getItem(seenReportsKey(userId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
        return new Set();
    }
};

const preview = (text, max = 90) => {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
};

export const NotificationProvider = ({ children }) => {
    const { user } = useAuth();
    const isModerator = user?.role === 'admin' || user?.role === 'moderator';
    const [notifications, setNotifications] = useState(() => loadFromStorage(user?.id));
    const [pendingReports, setPendingReports] = useState(0);

    // Zmiana użytkownika → przełącz zbiór powiadomień
    useEffect(() => {
        setNotifications(loadFromStorage(user?.id));
    }, [user?.id]);

    const persist = useCallback((userId, next) => {
        const trimmed = next.slice(0, MAX_NOTIFICATIONS);
        setNotifications(trimmed);
        try {
            localStorage.setItem(storageKey(userId), JSON.stringify(trimmed));
        } catch {
            // brak miejsca — powiadomienia są opcjonalne
        }
    }, []);

    // ------------------------------------------------------------------
    // Polling kolejki moderacji — alerty naruszeń dla ADMIN/MODERATOR
    // ------------------------------------------------------------------
    useEffect(() => {
        if (!isModerator || !user?.id) {
            setPendingReports(0);
            return undefined;
        }
        let cancelled = false;

        const poll = async () => {
            try {
                const queue = await communityService.getModerationQueue();
                const list = Array.isArray(queue) ? queue : [];
                setPendingReports(list.length);
                if (cancelled || list.length === 0) return;

                const seen = loadSeenReports(user.id);
                const fresh = list.filter((r) => !seen.has(String(r.id)));
                if (fresh.length === 0) return;

                const alerts = fresh.slice(0, 10).map((r) => ({
                    id: `mod-${r.id}`,
                    type: 'moderation',
                    reportId: r.id,
                    complaintId: r.complaintId,
                    messageId: r.messageId,
                    authorName: r.messageAuthorName || 'Użytkownik',
                    preview: r.reason,
                    messagePreview: preview(r.messageContent),
                    reportCount: r.reportCount,
                    createdAt: r.createdAt || new Date().toISOString(),
                    read: false,
                }));

                setNotifications((current) => {
                    const next = [...alerts, ...current]
                        .filter((n, idx, arr) => arr.findIndex((x) => x.id === n.id) === idx)
                        .slice(0, MAX_NOTIFICATIONS);
                    try {
                        localStorage.setItem(storageKey(user.id), JSON.stringify(next));
                    } catch { /* ignore */ }
                    return next;
                });
                // zaznacz jako „widziane”, aby alert nie wracał po odświeżeniu
                fresh.forEach((r) => seen.add(String(r.id)));
                try {
                    localStorage.setItem(seenReportsKey(user.id), JSON.stringify([...seen].slice(-200)));
                } catch { /* ignore */ }
            } catch { /* backend niedostępny — cisza */ }
        };

        poll();
        const timer = setInterval(poll, MODERATION_POLL_MS);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isModerator, user?.id]);

    /**
     * Zarejestruj odpowiedź na wiadomość bieżącego użytkownika.
     * Deduplikacja po id wiadomości-odpowiedzi (dopisek przy każdym odpytaniu
     * dyskusji / wiadomości z WebSocket nie tworzy duplikatów).
     */
    const notifyReply = useCallback((message) => {
        if (!user?.id || !message?.id || message.authorId === user.id) return;
        setNotifications((current) => {
            if (current.some((n) => n.messageId === message.id)) return current;
            const entry = {
                id: `n-${message.id}`,
                messageId: message.id,
                complaintId: message.complaintId,
                complaintTitle: null,
                authorName: message.authorName || 'Użytkownik',
                preview: preview(message.content),
                createdAt: message.createdAt || new Date().toISOString(),
                read: false,
            };
            const next = [entry, ...current].slice(0, MAX_NOTIFICATIONS);
            try {
                localStorage.setItem(storageKey(user.id), JSON.stringify(next));
            } catch { /* ignore */ }
            // Tytuł zgłoszenia dociągamy w tle (wymagany w treści powiadomienia)
            if (message.complaintId) {
                complaintService.getById(message.complaintId)
                    .then((c) => {
                        setNotifications((cur) => {
                            const withTitle = cur.map((n) => (
                                n.messageId === message.id ? { ...n, complaintTitle: c?.title ?? null } : n
                            ));
                            try {
                                localStorage.setItem(storageKey(user.id), JSON.stringify(withTitle));
                            } catch { /* ignore */ }
                            return withTitle;
                        });
                    })
                    .catch(() => { /* tytuł opcjonalny — pokażemy sam #ID */ });
            }
            return next;
        });
    }, [user?.id]);

    const markRead = useCallback((notificationId) => {
        setNotifications((current) => {
            const next = current.map((n) => (n.id === notificationId ? { ...n, read: true } : n));
            try {
                localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
            } catch { /* ignore */ }
            return next;
        });
    }, [user?.id]);

    const markAllRead = useCallback(() => {
        setNotifications((current) => {
            const next = current.map((n) => ({ ...n, read: true }));
            try {
                localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
            } catch { /* ignore */ }
            return next;
        });
    }, [user?.id]);

    // ЕДИНЫЙ селектор: дедупликация по id + сортировка (новые сверху).
    // Бейдж в шапке, счётчик в меню и рендер списка читают ТОЛЬКО этот массив —
    // цифры не могут разойтись.
    const visibleNotifications = useMemo(() => {
        const seen = new Set();
        const unique = notifications.filter((n) => {
            if (!n || seen.has(n.id)) return false;
            seen.add(n.id);
            return true;
        });
        return unique.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }, [notifications]);

    const unreadCount = useMemo(
        () => visibleNotifications.filter((n) => !n.read).length,
        [visibleNotifications],
    );

    const value = useMemo(() => ({
        notifications: visibleNotifications,
        unreadCount,
        notifyReply,
        markRead,
        markAllRead,
        pendingReports,
    }), [visibleNotifications, unreadCount, notifyReply, markRead, markAllRead, pendingReports]);

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const ctx = useContext(NotificationContext);
    if (!ctx) {
        // Bez providera (testy) — bezpieczny stan pusty
        return { notifications: [], unreadCount: 0, notifyReply: () => {}, markRead: () => {}, markAllRead: () => {}, pendingReports: 0 };
    }
    return ctx;
};

export default NotificationContext;
