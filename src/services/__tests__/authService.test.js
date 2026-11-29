import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authService } from '../authService';
import api from '../../config/api';

describe('authService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('login', () => {
    it('should successfully log in a user and return data', async () => {
      const mockResponse = { email: 'test@example.com', role: 'user' };
      vi.spyOn(api, 'post').mockResolvedValueOnce({ data: mockResponse });

      const result = await authService.login('test@example.com', 'password123');
      expect(result).toEqual(mockResponse);
    });

    it('should not expose tokens in the response body (Faza 2 – ciasteczka HttpOnly)', async () => {
      vi.spyOn(api, 'post').mockResolvedValueOnce({
        data: { email: 'test@example.com', role: 'admin' },
      });

      const result = await authService.login('test@example.com', 'password123');
      expect(result).toEqual({ email: 'test@example.com', role: 'admin' });
      expect(result.token).toBeUndefined();
    });
  });

  describe('session (Faza 2 – rotacja i wylogowanie)', () => {
    it('refresh powinien rotować sesję i zwracać email + rolę', async () => {
      vi.spyOn(api, 'post').mockResolvedValueOnce({
        data: { email: 'test@example.com', role: 'user' },
      });

      const result = await authService.refresh();
      expect(api.post).toHaveBeenCalledWith('/api/auth/refresh');
      expect(result).toEqual({ email: 'test@example.com', role: 'user' });
    });

    it('logout powinien odwołać sesję na backendzie', async () => {
      vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { message: 'Wylogowano' } });

      await authService.logout();
      expect(api.post).toHaveBeenCalledWith('/api/auth/logout');
    });

    it('logout nie rzuca błędu przy padającym backendzie', async () => {
      vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('network down'));

      await expect(authService.logout()).resolves.toBeUndefined();
    });
  });

  describe('register', () => {
    it('should successfully register a user', async () => {
      const mockResponse = { success: true };
      vi.spyOn(api, 'post').mockResolvedValueOnce({ data: mockResponse });

      const result = await authService.register('new@example.com', 'Pass123!', '123', 'John', 'Doe');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('password reset', () => {
    it('should successfully request password reset', async () => {
      vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { sent: true } });

      const result = await authService.requestPasswordReset('user@example.com');
      expect(result).toEqual({ sent: true });
    });

    it('should successfully confirm password reset', async () => {
      vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { updated: true } });

      const result = await authService.confirmPasswordReset('token123', 'newPass');
      expect(result).toEqual({ updated: true });
    });
  });
});