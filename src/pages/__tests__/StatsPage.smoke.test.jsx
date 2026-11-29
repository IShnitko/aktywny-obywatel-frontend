import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('../../config/api', () => ({
    default: { get: vi.fn(() => Promise.resolve({ data: [] })), post: vi.fn(() => Promise.resolve({ data: {} })) },
}));
vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal();
    return { ...actual, useNavigate: () => vi.fn() };
});

import StatsPage from '../StatsPage';

describe('StatsPage smoke', () => {
    it('рендерится без краша', async () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        render(<StatsPage />);
        await new Promise((r) => setTimeout(r, 100));
        const realErrors = errSpy.mock.calls
            .map((c) => String(c[0]))
            .filter((s) => !s.includes('not wrapped in act'));
        errSpy.mockRestore();
        expect(realErrors).toEqual([]);
    });
});
