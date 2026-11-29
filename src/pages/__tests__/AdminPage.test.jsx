// @vitest-environment jsdom
// Test Panelu Administracyjnego w układzie Dashboard z bocznym menu (stan obecny):
// sekcje boczne, zakładka Zgłoszenia i Routing (status + CSV), Użytkownicy
// oraz Strefa Urzędnika (symulator instytucji S7).
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AdminPage from '../AdminPage';
import { ThemeProvider, createTheme } from '@mui/material';

// Sparametryzowany mock dla react-hot-toast
vi.mock('react-hot-toast', () => ({
    default: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

// Mockowanie modułu adminService (kontrakt obecny: PagedResponseDto + mapowanie etykiet)
vi.mock('../../services/adminService', () => ({
    adminService: {
        getAllReports: vi.fn(),
        exportReportsCSV: vi.fn(),
        updateReportStatus: vi.fn(),
        updateReport: vi.fn(),
        getRoutingRules: vi.fn(),
        updateRoutingRules: vi.fn(),
        getDepartments: vi.fn(),
        createDepartment: vi.fn(),
        updateDepartment: vi.fn(),
        deleteDepartment: vi.fn(),
        getStats: vi.fn(),
        getUsers: vi.fn(),
        deleteUser: vi.fn(),
        generateDepartmentApiKey: vi.fn(),
    },
}));

// adminCacheStore pobiera dodatkowe dane z tych serwisów
vi.mock('../../services/communityService', () => ({
    communityService: {
        getModerationQueue: vi.fn().mockResolvedValue([]),
        getModerationLog: vi.fn().mockResolvedValue([]),
        getCommunityStats: vi.fn().mockResolvedValue(null),
        startConsultation: vi.fn().mockResolvedValue({}),
    },
}));

vi.mock('../../services/categorySuggestionService', () => ({
    categorySuggestionService: {
        getAll: vi.fn().mockResolvedValue([]),
    },
}));

vi.mock('../../services/statsService', () => ({
    statsService: {
        getDistricts: vi.fn().mockResolvedValue([]),
    },
}));

// Strefa Urzędnika korzysta z symulatora integracji (S7)
vi.mock('../../services/integrationApi', () => ({
    integrationApi: {
        getSimulator: vi.fn().mockResolvedValue([]),
        getOutbox: vi.fn().mockResolvedValue([]),
        getInboundLog: vi.fn().mockResolvedValue([]),
        setMode: vi.fn(),
        getExternalInbox: vi.fn().mockResolvedValue([]),
        sendExternalStatus: vi.fn(),
        pullComplaints: vi.fn().mockResolvedValue([]),
        pushStatusByApiKey: vi.fn(),
        // Faza 5: odporny pipeline dostarczeń + test połączenia
        getDeliveries: vi.fn().mockResolvedValue([]),
        testConnection: vi.fn(),
    },
}));

import { adminService } from '../../services/adminService';
import toast from 'react-hot-toast';

const renderWithTheme = (ui) => render(
    <MemoryRouter initialEntries={['/admin']}>
        <ThemeProvider theme={createTheme()}>
            {ui}
        </ThemeProvider>
    </MemoryRouter>,
);

const mockReportsData = {
    content: [
        { id: 1, title: 'Dziura w jezdni', category: 'Drogi', status: 'NEW', statusLabel: 'Zgłoszone', statusColor: '#2196f3', createdAt: '2026-06-21', author: { firstName: 'Jan', email: 'jan@test.pl' }, assignedDepartment: null, urgent: false },
        { id: 2, title: 'Niedziałająca latarnia', category: 'Oświetlenie', status: 'IN_PROGRESS', statusLabel: 'W realizacji', statusColor: '#ff9800', createdAt: '2026-06-20', author: { firstName: 'Ala', email: 'ala@test.pl' }, assignedDepartment: 'ZDiUM', urgent: false },
    ],
    totalElements: 2,
    totalPages: 1,
};

const mockUsersData = [
    { id: 1, email: 'jan@kowalski.pl', createdAt: '2026-01-01', reports: 3 },
];

describe('AdminPage Component (dashboard z bocznym menu)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        adminService.getAllReports.mockResolvedValue(mockReportsData);
        adminService.getStats.mockResolvedValue({ total: 2, byStatus: [{ status: 'NEW', count: 1 }], byCategory: [] });
        adminService.getUsers.mockResolvedValue(mockUsersData);
        adminService.getDepartments.mockResolvedValue([]);
        global.URL.createObjectURL = vi.fn(() => 'mock-url');
        global.URL.revokeObjectURL = vi.fn();
    });

    it('renders sidebar sections and main layout titles', async () => {
        renderWithTheme(<AdminPage />);

        expect(screen.getByRole('heading', { name: /Panel Administracyjny/i })).toBeInTheDocument();
        expect(screen.getByText('Inicjatywy mieszkańców')).toBeInTheDocument();
        expect(screen.getByText('Zgłoszenia i Routing')).toBeInTheDocument();
        expect(screen.getByText('Strefa Urzędnika (Instytucje)')).toBeInTheDocument();
        expect(screen.getByText('Moderacja społeczności')).toBeInTheDocument();
        expect(screen.getByText('Analityka i SLA')).toBeInTheDocument();
        expect(screen.getByText('Użytkownicy')).toBeInTheDocument();
    });

    describe('Reports Tab (Zgłoszenia i Routing)', () => {
        const openReportsTab = async (user) => {
            renderWithTheme(<AdminPage />);
            await user.click(screen.getByText('Zgłoszenia i Routing'));
        };

        it('renders reports list from API correctly', async () => {
            const user = userEvent.setup();
            await openReportsTab(user);

            expect(await screen.findByText('Dziura w jezdni')).toBeInTheDocument();
            expect(screen.getByText('Niedziałająca latarnia')).toBeInTheDocument();
            expect(adminService.getAllReports).toHaveBeenCalled();
        });

        it('allows updating report status through dialog window', async () => {
            const user = userEvent.setup();
            adminService.updateReportStatus.mockResolvedValueOnce({ success: true });
            await openReportsTab(user);

            const editButtons = await screen.findAllByRole('button', { name: /Edytuj zgłoszenie/i });
            await user.click(editButtons[0]);

            expect(screen.getByText(/Zgłoszenie #1 — status/i)).toBeInTheDocument();

            const submitBtn = screen.getByRole('button', { name: /^Zapisz$/ });
            await user.click(submitBtn);

            await waitFor(() => {
                expect(adminService.updateReportStatus).toHaveBeenCalledWith(1, 'NEW', null);
                expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('zaktualizowany'));
            });
        });

        it('triggers CSV download workflow successfully', async () => {
            const user = userEvent.setup();
            adminService.exportReportsCSV.mockResolvedValueOnce({ csvContent: 'id,title\n1,Dziura' });
            await openReportsTab(user);

            const csvBtn = await screen.findByRole('button', { name: /CSV/i });
            await user.click(csvBtn);

            await waitFor(() => {
                expect(adminService.exportReportsCSV).toHaveBeenCalled();
                expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('Wyeksportowano'));
            });
        });
    });

    describe('Users Tab (Użytkownicy)', () => {
        it('handles user profile termination sequences correctly', async () => {
            const user = userEvent.setup();
            adminService.deleteUser.mockResolvedValueOnce({ success: true });
            // Faza 4 (RODO): usunięcie wymaga potwierdzenia (anonimizacja zamiast twardego DELETE)
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

            renderWithTheme(<AdminPage />);
            await user.click(screen.getByText('Użytkownicy'));

            await waitFor(() => {
                expect(screen.getByText('jan@kowalski.pl')).toBeInTheDocument();
            });

            const deleteButton = await screen.findByRole('button', { name: /Usuń konto/ });
            await user.click(deleteButton);

            await waitFor(() => {
                expect(adminService.deleteUser).toHaveBeenCalledWith(1);
                expect(toast.success).toHaveBeenCalledWith(
                    expect.stringContaining('zanonimizowane'));
            });
            confirmSpy.mockRestore();
        });
    });

    describe('Officer Tab (Strefa Urzędnika)', () => {
        it('renders the institution workspace section with integration inspector', async () => {
            const user = userEvent.setup();
            renderWithTheme(<AdminPage />);
            await user.click(screen.getByText('Strefa Urzędnika (Instytucje)'));

            // Nagłówek strefy urzędnika + wybór instytucji + wskazówka startowa
            expect(await screen.findByText('Strefa Urzędnika (Instytucje)', { selector: 'h6' })).toBeInTheDocument();
            await waitFor(() => {
                // etykieta InputLabel + wyświetlana wartość Selecta — co najmniej jedno
                expect(screen.getAllByText(/Wybierz instytucję \/ wydział/i).length).toBeGreaterThan(0);
            });
            // Bez wybranej instytucji pokazywana jest wskazówka (strefa pracy i inspektor po wyborze)
            expect(screen.getByText(/Wybierz instytucję, aby zobaczyć/i)).toBeInTheDocument();
        });
    });
});
