// integrationApi.js — Live Integration Inspector: rejestr dostarczeń (outbox),
// dziennik webhooków, konsola symulatora zewnętrznych systemów instytucji (S7)
// oraz kanał PULL instytucji (wywołania z nagłówkiem X-Api-Key — jak system urzędu).
import api from '../config/api';

export const integrationApi = {
    // --- Rejestr dostarczeń (outbox, WF-89) ---
    getOutbox: () => api.get('/api/admin/integration/outbox').then((r) => r.data),
    retryOutbox: (id) => api.post(`/api/admin/integration/outbox/${id}/retry`).then((r) => r.data),

    // --- Dziennik webhooków instytucji (WF-88) ---
    getInboundLog: () => api.get('/api/admin/integration/inbound-log').then((r) => r.data),

    // --- Symulator zewnętrznych systemów (Chaos Engineering) ---
    getSimulator: () => api.get('/api/admin/integration/simulator').then((r) => r.data),
    setMode: (code, mode) => api.post(`/api/admin/integration/simulator/${code}/mode`, { mode }).then((r) => r.data),
    getExternalInbox: (code) => api.get(`/api/admin/integration/simulator/${code}/inbox`).then((r) => r.data),
    sendExternalStatus: (code, caseId, body) =>
        api.post(`/api/admin/integration/simulator/${code}/cases/${caseId}/external-status`, body).then((r) => r.data),
    getInstitutionComplaints: (code) =>
        api.get(`/api/admin/integration/simulator/${code}/complaints`).then((r) => r.data),

    // --- Kanał A: REST PULL instytucji (przeglądarka = system urzędu, X-Api-Key) ---
    pullComplaints: (apiKey) =>
        api.get('/api/integration/complaints', { headers: { 'X-Api-Key': apiKey } }).then((r) => r.data),
    pushStatusByApiKey: (apiKey, body) =>
        api.post('/api/integration/status', body, { headers: { 'X-Api-Key': apiKey } }).then((r) => r.data),
    pushObjectionByApiKey: (apiKey, body) =>
        api.post('/api/integration/objection', body, { headers: { 'X-Api-Key': apiKey } }).then((r) => r.data),

    // --- Faza 5: odporny pipeline dostarczeń i integracje instytucji ---
    // Test dostępności + autoryzacji systemu instytucji (SSRF-guard, POST)
    testConnection: (departmentId) =>
        api.post(`/api/admin/institutions/${departmentId}/test-connection`).then((r) => r.data),
    // Kanoniczny rejestr dostarczeń (delivery + delivery_attempt z rozliczeniem prób)
    getDeliveries: () => api.get('/api/admin/integration/deliveries').then((r) => r.data),
};

export default integrationApi;
