import api from '../config/api';
//import { USE_MOCK } from '../config/mock';
const USE_MOCK = false;
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

/**
 * Autoryzacja (Faza 2): sesja w ciasteczkach HttpOnly wystawianych przez backend.
 * Odpowiedzi login/refresh NIE zawierają tokenów – jedynie email + rolę.
 */
export const authService = {
  async login(email, password) {
    if (USE_MOCK) {
      await delay(500);
      return {
        email: email,
        role: email === 'admin@aktywnyobywatel.pl' ? 'admin' : 'user',
      };
    }
    const { data } = await api.post('/api/auth/login', { email, password });
    return data; // { email, role } – tokeny w ciasteczkach HttpOnly
  },

  /** Rotacja sesji: backend wymienia refresh token na nową parę ciasteczek. */
  async refresh() {
    const { data } = await api.post('/api/auth/refresh');
    return data; // { email, role }
  },

  /** Wylogowanie: backend odwołuje refresh token i czyści ciasteczka. */
  async logout() {
    try {
      await api.post('/api/auth/logout');
    } catch (error) {
      // Wylogowanie lokalne zawsze ma się udać (np. przy padającym backendzie)
      console.warn('Logout request failed – ciasteczka wyczyszczone lokalnie', error);
    }
  },

  async register(email, password, phoneNumber, firstName, lastName) {
    if (USE_MOCK) {
      await delay(500);
      return {
        verificationToken: 'mock-verification-token'
      };
    }
    const { data } = await api.post("/api/auth/register", {
      email: email, password: password, phoneNumber: phoneNumber, firstName: firstName, lastName: lastName
    });
    return data;
  },

  async requestPasswordReset(email) {
    if (USE_MOCK) {
      await delay(600);
      // Always return success to avoid user enumeration
      return {};
    }
    const { data } = await api.post('/api/auth/request-password-reset', { email });
    return data;
  },

  async confirmPasswordReset(token, newPassword) {
    if (USE_MOCK) {
      await delay(600);
      return {};
    }
    const { data } = await api.post(`/api/auth/confirm-password-reset?token=${encodeURIComponent(token)}`, { newPassword });
    return data;
  },

  async changePassword(currentPassword, newPassword) {
    if (USE_MOCK) {
      await delay(500);
      return {};
    }
    const { data } = await api.put('/api/users/password', { currentPassword, newPassword });
    return data;
  },
};
