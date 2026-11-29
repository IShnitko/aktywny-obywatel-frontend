// communityService.js — klient REST modułu community (WF-36…WF-82)
import api from '../config/api';

export const communityService = {
  // ---------- Kwalifikacja (WF-39, WF-36) ----------
  async getAssessment(complaintId) {
    const { data } = await api.get(`/api/complaints/${complaintId}/assessment`);
    return data;
  },

  async vote(complaintId, option) {
    await api.post(`/api/complaints/${complaintId}/assessment/vote`, { option });
  },

  // Ręczne uruchomienie konsultacji — także dla kategorii wykluczonych polityką (WF-35)
  async startConsultation(complaintId) {
    await api.post(`/api/complaints/${complaintId}/assessment/start`);
  },

  // ---------- Dyskusja (WF-42…WF-51) ----------
  async getMessages(complaintId, before) {
    const params = before ? { before } : {};
    const { data } = await api.get(`/api/complaints/${complaintId}/messages`, { params });
    // Gość dostaje jedynie liczbę wiadomości (WF-42)
    if (data.messageCount !== undefined) {
      return { messages: [], nextCursor: null, guestCount: data.messageCount };
    }
    return { messages: data.messages ?? [], nextCursor: data.nextCursor ?? null, guestCount: null };
  },

  async postMessage(complaintId, content, replyToId = null) {
    const { data } = await api.post(`/api/complaints/${complaintId}/messages`, { content, replyToId });
    return data;
  },

  async editMessage(complaintId, messageId, content) {
    const { data } = await api.patch(`/api/complaints/${complaintId}/messages/${messageId}`, { content });
    return data;
  },

  async deleteMessage(complaintId, messageId) {
    const { data } = await api.delete(`/api/complaints/${complaintId}/messages/${messageId}`);
    return data;
  },

  async pinMessage(complaintId, messageId) {
    await api.post(`/api/complaints/${complaintId}/messages/${messageId}/pin`);
  },

  async unpinMessage(complaintId, messageId) {
    await api.post(`/api/complaints/${complaintId}/messages/${messageId}/unpin`);
  },

  async reportMessage(complaintId, messageId, reason) {
    await api.post(`/api/complaints/${complaintId}/messages/${messageId}/report`, { reason });
  },

  // Bezpośrednie ukrycie / przywrócenie wiadomości przez moderatora (WF-76)
  async hideMessage(messageId, reason) {
    await api.post(`/api/moderation/messages/${messageId}/hide`, { reason });
  },

  async showMessage(messageId, reason) {
    await api.post(`/api/moderation/messages/${messageId}/show`, { reason });
  },

  // ---------- Inicjatywy (WF-52…WF-64) ----------
  async getInitiatives(complaintId) {
    const { data } = await api.get(`/api/complaints/${complaintId}/initiatives`);
    return data;
  },

  async createInitiative(complaintId, payload) {
    const { data } = await api.post(`/api/complaints/${complaintId}/initiatives`, payload);
    return data;
  },

  async getInitiative(id) {
    const { data } = await api.get(`/api/initiatives/${id}`);
    return data;
  },

  async acceptSafetyRules() {
    await api.post('/api/me/safety-acceptance');
  },

  async getSafetyStatus() {
    const { data } = await api.get('/api/me/safety-acceptance');
    return data;
  },

  async declareParticipation(initiativeId, answer) {
    const { data } = await api.post(`/api/initiatives/${initiativeId}/declaration`, { answer });
    return data;
  },

  async rescheduleInitiative(initiativeId, payload) {
    await api.patch(`/api/initiatives/${initiativeId}`, payload);
  },

  async cancelInitiative(initiativeId, reason) {
    await api.post(`/api/initiatives/${initiativeId}/cancel`, { reason });
  },

  async startInitiative(initiativeId) {
    await api.post(`/api/initiatives/${initiativeId}/start`);
  },

  async submitReport(initiativeId, payload) {
    await api.post(`/api/initiatives/${initiativeId}/report`, payload);
  },

  async verifyReport(initiativeId, confirms) {
    await api.post(`/api/initiatives/${initiativeId}/report/verify`, { confirms });
  },

  async addResource(initiativeId, name, quantity) {
    const { data } = await api.post(`/api/initiatives/${initiativeId}/resources`, { name, quantity });
    return data;
  },

  async pledgeResource(initiativeId, resourceId, quantity) {
    await api.post(`/api/initiatives/${initiativeId}/resources/${resourceId}/pledge`, { quantity });
  },

  async getResources(initiativeId) {
    const { data } = await api.get(`/api/initiatives/${initiativeId}/resources`);
    return data;
  },

  calendarUrl(initiativeId) {
    return `/api/initiatives/${initiativeId}/calendar.ics`;
  },

  async getUpcoming(lat, lon, radiusKm = 5) {
    const { data } = await api.get('/api/initiatives/upcoming', {
      params: { lat, lon, radiusKm },
    });
    return data;
  },

  // ---------- Moje inicjatywy, mapa (WF-74, WF-72) ----------
  async getMyInitiatives() {
    const { data } = await api.get('/api/me/initiatives');
    return data;
  },

  async getMapIds(filter) {
    const { data } = await api.get('/api/community/map', { params: { filter } });
    return data;
  },

  // ---------- Moderacja (WF-77…WF-79, WF-38, WF-41) ----------
  async getModerationQueue() {
    const { data } = await api.get('/api/moderation/queue');
    return data;
  },

  async resolveReport(reportId, action, note) {
    await api.post(`/api/moderation/queue/${reportId}/resolve`, { action, note });
  },

  async banUser(userId, until, reason) {
    await api.post('/api/moderation/bans', { userId, until, reason });
  },

  async unbanUser(userId) {
    await api.post(`/api/moderation/bans/${userId}/unban`);
  },

  async getModerationLog() {
    const { data } = await api.get('/api/moderation/log');
    return data;
  },

  async acceptQualification(complaintId) {
    await api.post(`/api/moderation/complaints/${complaintId}/qualification/accept`);
  },

  async overrideQualification(complaintId, approved, reason) {
    await api.post(`/api/moderation/complaints/${complaintId}/qualification/override`, { approved, reason });
  },

  async decideInitiative(initiativeId, accept, reason) {
    await api.post(`/api/moderation/initiatives/${initiativeId}/decision`, { accept, reason });
  },

  async resolveInitiativeReport(initiativeId, accept, reason) {
    await api.post(`/api/moderation/initiatives/${initiativeId}/report/resolve`, { accept, reason });
  },

  // ---------- Administracja (WF-34, WF-81, WF-82) ----------
  async getPolicies() {
    const { data } = await api.get('/api/admin/community/policies');
    return data;
  },

  async setPolicy(categoryCode, level) {
    await api.put(`/api/admin/community/policies/${categoryCode}`, { level });
  },

  async getParams() {
    const { data } = await api.get('/api/admin/community/params');
    return data;
  },

  async updateParams(overrides) {
    const { data } = await api.put('/api/admin/community/params', overrides);
    return data;
  },

  async getCommunityStats() {
    const { data } = await api.get('/api/admin/community/stats');
    return data;
  },
};
