// websocketService.js — dyskusja na żywo (WF-44, WNF-18/19/24/26)
// WebSocket służy wyłącznie do rozgłaszania; wysyłka idzie przez REST,
// więc walidacja i autoryzacja są po stronie serwera w jednym miejscu.
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client/dist/sockjs';

let client = null;

function wsUrl() {
  const base = import.meta.env.VITE_API_URL ?? '';
  return `${base}/ws`;
}

/** Nawiązuje połączenie STOMP z tokenem JWT w CONNECT (WNF-26). */
export function connectDiscussion(onMessage) {
  const token = localStorage.getItem('token');
  client = new Client({
    webSocketFactory: () => new SockJS(wsUrl()),
    connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onStompConnected: () => {},
  });
  client._handlers = { onMessage };
  client.onConnect = () => {
    // handler subskrypcji dodawany przez subscribeToComplaint
    client._handlers?.onConnect?.();
  };
  client.activate();
  return client;
}

/** Subskrybuje kanał dyskusji zgłoszenia /topic/complaints/{id}/messages. */
export function subscribeToComplaint(stompClient, complaintId, onMessage) {
  if (!stompClient || !stompClient.connected) {
    // brak połączenia – odpytowanie przejmuje brakujące wiadomości (WNF-24)
    return null;
  }
  return stompClient.subscribe(`/topic/complaints/${complaintId}/messages`, (frame) => {
    try {
      onMessage(JSON.parse(frame.body));
    } catch (error) {
      console.error('Nie udało się przetworzyć wiadomości dyskusji', error);
    }
  });
}

export function disconnectDiscussion(stompClient) {
  if (stompClient) {
    stompClient.deactivate();
  }
}
