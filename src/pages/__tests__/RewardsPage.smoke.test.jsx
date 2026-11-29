import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

// Мокаем axios-клиент, чтобы RewardsPage рендерился без сети
vi.mock('../../config/api', () => ({
    default: { get: vi.fn(() => Promise.resolve({ data: [] })), post: vi.fn(() => Promise.resolve({ data: {} })) },
}));
vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal();
    return { ...actual, useNavigate: () => vi.fn() };
});
vi.mock('../../context/AuthContext', () => ({
    useAuth: () => ({ user: { email: 'test@test.pl', role: 'user' } }),
}));

import RewardsPage from '../RewardsPage';

describe('RewardsPage smoke', () => {
    it('рендерится без краша', async () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        render(<RewardsPage />);
        await new Promise((r) => setTimeout(r, 100));
        const realErrors = errSpy.mock.calls
            .map((c) => String(c[0]))
            .filter((s) => !s.includes('not wrapped in act'));
        errSpy.mockRestore();
        expect(realErrors).toEqual([]);
    });
});
