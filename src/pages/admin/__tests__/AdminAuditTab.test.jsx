import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import AdminAuditTab from '../AdminAuditTab';
import { adminService } from '../../../services/adminService';
import toast from 'react-hot-toast';

// Panel audytu (Faza 4): przegląd, filtry i eksport niezmiennego dziennika audytu
vi.mock('../../../services/adminService', () => ({
    adminService: {
        getAuditLog: vi.fn(),
        exportAuditCSV: vi.fn(),
    },
}));

vi.mock('react-hot-toast', () => ({
    default: { success: vi.fn(), error: vi.fn() },
}));

const theme = createTheme();

const renderTab = () => render(
    <MemoryRouter>
        <ThemeProvider theme={theme}>
            <AdminAuditTab />
        </ThemeProvider>
    </MemoryRouter>,
);

const sampleEntry = {
    id: 100,
    timestamp: '2026-11-19T12:34:56',
    actorId: 1,
    actorRole: 'ADMIN',
    action: 'USER_BLOCKED',
    targetType: 'USER',
    targetId: '42',
    metadataJson: '{"sessionsRevoked":true}',
    ipHash: '0123456789abcdef0123456789abcdef',
};

describe('AdminAuditTab (Dziennik audytu — Faza 4)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        adminService.getAuditLog.mockResolvedValue({
            content: [sampleEntry],
            pageNumber: 0,
            pageSize: 25,
            totalElements: 1,
            totalPages: 1,
        });
    });

    it('pobiera i wyświetla wpisy dziennika audytu z rołą aktora i celem', async () => {
        renderTab();

        await waitFor(() => {
            expect(adminService.getAuditLog).toHaveBeenCalled();
            expect(screen.getByText('USER BLOCKED')).toBeInTheDocument();
            expect(screen.getByText('USER #42')).toBeInTheDocument();
            expect(screen.getByText('sessionsRevoked: true')).toBeInTheDocument();
        });
    });

    it('wysyła wybrany filtr działania do API', async () => {
        const user = userEvent.setup();
        renderTab();

        await waitFor(() => expect(adminService.getAuditLog).toHaveBeenCalledTimes(1));

        const select = screen.getByLabelText('Działanie');
        await user.click(select);
        await user.click(screen.getByRole('option', { name: 'USER BLOCKED' }));

        await waitFor(() => {
            expect(adminService.getAuditLog).toHaveBeenLastCalledWith(
                expect.objectContaining({ action: 'USER_BLOCKED' }), 0, 25);
        });
    });

    it('filtr aktora (ID) trafia do zapytania', async () => {
        const user = userEvent.setup();
        renderTab();

        await waitFor(() => expect(adminService.getAuditLog).toHaveBeenCalledTimes(1));

        await user.type(screen.getByLabelText('ID aktora'), '7');

        await waitFor(() => {
            expect(adminService.getAuditLog).toHaveBeenLastCalledWith(
                expect.objectContaining({ actorId: '7' }), 0, 25);
        });
    });

    it('eksportuje dziennik audytu do CSV jako plik', async () => {
        const user = userEvent.setup();
        const blob = new Blob(['ID;Dzialanie\n1;USER_BLOCKED'], { type: 'text/csv' });
        adminService.exportAuditCSV.mockResolvedValueOnce(blob);
        // jsdom nie implementuje URL.createObjectURL — podmieniamy na sztuczne wersje
        const createObjectURLSpy = vi.fn(() => 'blob:mock');
        const revokeSpy = vi.fn();
        const clickSpy = vi.fn();
        const originalCreate = URL.createObjectURL;
        const originalRevoke = URL.revokeObjectURL;
        const originalClick = HTMLAnchorElement.prototype.click;
        URL.createObjectURL = createObjectURLSpy;
        URL.revokeObjectURL = revokeSpy;
        HTMLAnchorElement.prototype.click = clickSpy;

        renderTab();
        await waitFor(() => expect(adminService.getAuditLog).toHaveBeenCalled());

        await user.click(screen.getByRole('button', { name: /Eksport CSV/i }));

        await waitFor(() => {
            expect(adminService.exportAuditCSV).toHaveBeenCalled();
            expect(toast.success).toHaveBeenCalledWith(
                expect.stringContaining('wyeksportowany'));
        });

        URL.createObjectURL = originalCreate;
        URL.revokeObjectURL = originalRevoke;
        HTMLAnchorElement.prototype.click = originalClick;
    });

    it('pokazuje informację o braku wpisów', async () => {
        adminService.getAuditLog.mockResolvedValue({
            content: [], pageNumber: 0, pageSize: 25, totalElements: 0, totalPages: 0,
        });
        renderTab();

        await waitFor(() => {
            expect(screen.getByText('Brak wpisów spełniających kryteria.')).toBeInTheDocument();
        });
    });
});
