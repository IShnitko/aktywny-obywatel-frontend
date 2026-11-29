import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

const TEST_REPORT = {
    id: 1,
    title: 'Dziura w jezdni',
    description: 'Test description',
    category: 'roads',
    status: 'NEW',
    createdAt: '2026-11-01T10:00:00',
    viewCount: 3,
    urgent: false,
    urgentVotes: 0,
    address: { latitude: 51.1079, longitude: 17.0385, displayName: 'Testowa 1', street: 'Testowa' },
};

vi.mock('../../config/api', () => ({
    default: { get: vi.fn((_url) => Promise.resolve({ data: _url.includes('complaints/1') ? TEST_REPORT : [] })), post: vi.fn(() => Promise.resolve({ data: {} })) },
}));
vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        useParams: () => ({ id: '1' }),
        Link: actual.Link,
    };
});
vi.mock('../../context/AuthContext', () => ({
    useAuth: () => ({ user: null, loading: false }),
}));
vi.mock('../../context/NotificationContext', () => ({
    NotificationProvider: ({ children }) => children,
    useNotifications: () => ({ notifications: [], unreadCount: 0, markRead: vi.fn(), markAllRead: vi.fn() }),
}));

import ReportDetailPage from '../ReportDetailPage';
import { MemoryRouter } from 'react-router-dom';

describe('ReportDetailPage smoke', () => {
    it('рендерится без краша (loading-состояние)', async () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        render(<MemoryRouter><ReportDetailPage /></MemoryRouter>);
        await new Promise((r) => setTimeout(r, 150));
        const realErrors = errSpy.mock.calls
            .map((c) => String(c[0]))
            .filter((s) => !s.includes('not wrapped in act'));
        errSpy.mockRestore();
        expect(realErrors).toEqual([]);
    });
});
