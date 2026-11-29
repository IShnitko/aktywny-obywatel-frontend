// websocketService.js — dyskusja na żywo (WF-44, WNF-18/19/24/26)
// WebSocket służy wyłącznie do rozgłaszania; wysyłka idzie przez REST,
// więc walidacja i autoryzacja są po stronie serwera w jednym miejscu.
// Faza 2: sesja STOMP jest uwierzytelniana ciasteczkiem HttpOnly (ao_access)
// z handshake SockJS — JavaScript nie ma dostępu do tokena, więc CONNECT nie
// przesyła nagłówka Authorization.
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client/dist/sockjs';

let client = null;

function wsUrl() {
  const base = import.meta.env.VITE_API_URL ?? '';
  return `${base}/ws`;
}

/** Nawiązuje połączenie STOMP (uwierzytelnienie z ciasteczka sesyjnego w handshake). */
export function connectDiscussion(onMessage) {
  client = new Client({
    webSocketFactory: () => new SockJS(wsUrl()),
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
