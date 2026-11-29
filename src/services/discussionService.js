const MAX_TEXT_LENGTH = 500;

export const buildDiscussionUrl = (complaintId, baseUrl = import.meta.env.VITE_API_URL ?? '') => {
    const base = baseUrl
        ? new URL(baseUrl)
        : new URL(window.location.origin);
    base.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${base.origin}/ws/discussions/${encodeURIComponent(complaintId)}`;
};

export const parseDiscussionMessage = (raw) => {
    try {
        const data = JSON.parse(raw);
        if (typeof data?.text !== 'string' || !data.text.trim()) return null;
        return {
            author: typeof data.author === 'string' && data.author.trim() ? data.author.slice(0, 50) : 'Gość',
            text: data.text.slice(0, MAX_TEXT_LENGTH),
            at: typeof data.at === 'string' ? data.at : new Date().toISOString(),
        };
    } catch {
        return null;
    }
};

export const discussionService = {
    MAX_TEXT_LENGTH,

    connect(complaintId, { onMessage, onOpen, onClose } = {}) {
        const socket = new WebSocket(buildDiscussionUrl(complaintId));
        socket.onopen = () => onOpen?.();
        socket.onclose = () => onClose?.();
        socket.onmessage = (event) => {
            const message = parseDiscussionMessage(event.data);
            if (message) onMessage?.(message);
        };

        return {
            send(author, text) {
                const trimmed = text.trim().slice(0, MAX_TEXT_LENGTH);
                if (!trimmed || socket.readyState !== WebSocket.OPEN) return false;
                socket.send(JSON.stringify({ author, text: trimmed, at: new Date().toISOString() }));
                return true;
            },
            close() {
                socket.onclose = null;
                socket.close();
            },
        };
    },
};
