// Faza 3 — automatyczny audyt WCAG 2.1 AA (axe-core / vitest-axe).
// Kluczowe strony: główna, mapa (widok mapy i lista dostępna z klawiatury),
// formularz nowego zgłoszenia, karta zgłoszenia, deklaracja dostępności,
// panel administracyjny. Każdy test oczekuje zero naruszeń poziomu A i AA.
// Uwaga: color-contrast w jsdom zwraca „incomplete” (brak layoutu) — realny
// kontrast weryfikowany manualnie + tryb wysokiego kontrastu w UI.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { axe } from 'vitest-axe';
// Матчер лежит в подпути dist (в main экспортирован только axe)
import { toHaveNoViolations } from 'vitest-axe/dist/matchers.js';

// Audyty axe (render + pełny skan) pod obciążeniem parallel-run potrafią
// przekroczyć domyślny 5 s — ustalam jawny limit dla wszystkich testów pliku.
vi.setConfig({ testTimeout: 20000, hookTimeout: 20000 });

expect.extend({ toHaveNoViolations });

// ---------------------------------------------------------------------------
// Wspólne środowisko dokumentu (reguły document-title / html-has-lang)
// ---------------------------------------------------------------------------
beforeEach(() => {
    document.title = 'Aktywny Obywatel — Portal Mieszkańców';
    document.documentElement.lang = 'pl';
    localStorage.clear();
});

// ===========================================================================
// 1) Deklaracja dostępności — dokument ustawowy, pełna treść bez mocków API
// ===========================================================================
import AccessibilityDeclarationPage from '../AccessibilityDeclarationPage';

describe('A11y — Deklaracja dostępności', () => {
    it('ma zero naruszeń axe (A/AA) i wymagane maszyny czytelne identyfikatory', async () => {
        const { container } = render(
            <MemoryRouter>
                <AccessibilityDeclarationPage />
            </MemoryRouter>,
        );

        // Identyfikatory wymagane polskim standardem deklaracji
        ['a11y-podmiot', 'a11y-url', 'a11y-data-publikacja', 'a11y-data-aktualizacja',
            'a11y-status', 'a11y-oswiadczenie', 'a11y-data-sporzadzenie', 'a11y-kontakt',
            'a11y-procedura', 'a11y-architektura'].forEach((id) => {
            expect(document.getElementById(id), `brakuje #${id}`).toBeInTheDocument();
        });

        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});

// ===========================================================================
// 2) Mapa zgłoszeń — widok mapy i widok listy (pełna alternatywa z klawiatury)
// ===========================================================================
vi.mock('../../components/Map/ReportMap', () => ({
    default: ({ reports, onBoundsChange }) => {
        // Realna mapa zgłasza bounds po montowaniu — мок делает то же после рендера,
        // чтобы страница загрузила данные и вышла из состояния loading
        setTimeout(() => onBoundsChange?.({ south: 51.0, west: 16.9, north: 51.2, east: 17.2 }), 0);
        return <div data-testid="mock-report-map">Mapa (zgłoszeń: {reports.length})</div>;
    },
}));

vi.mock('../../services/complaintService', () => ({
    complaintService: {
        getAll: vi.fn().mockResolvedValue([]),
        getCategories: vi.fn().mockResolvedValue([]),
        getById: vi.fn().mockResolvedValue({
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
        }),
        incrementView: vi.fn().mockResolvedValue({}),
        setUrgentConfirmation: vi.fn().mockResolvedValue({}),
        addAttachment: vi.fn().mockResolvedValue({}),
        getMapReports: vi.fn().mockResolvedValue([
            {
                id: '101',
                title: 'Dziura w jezdni na ul. Legnickiej',
                description: 'Głęboka dziura w prawym pasie',
                status: 'NEW',
                category: 'roads',
                createdAt: '2026-11-01T10:00:00',
                address: { street: 'Legnicka', houseNumber: '10', displayName: 'Legnicka 10' },
            },
            {
                id: '102',
                title: 'Zgaszona latarnia przy parku',
                description: 'Latarnia nie świeci od tygodnia',
                status: 'IN_PROGRESS',
                category: 'lighting',
                createdAt: '2026-11-05T12:30:00',
                address: { street: 'Sądowa', houseNumber: '3', displayName: 'Sądowa 3' },
            },
        ]),
        getAttachments: vi.fn().mockResolvedValue([]),
    },
}));

import PublicMapPage from '../PublicMapPage';

describe('A11y — Mapa zgłoszeń (widok mapy i lista)', () => {
    it('widok mapy: zero naruszeń axe (A/AA)', async () => {
        const { container } = render(
            <MemoryRouter>
                <PublicMapPage />
            </MemoryRouter>,
        );
        await screen.findByTestId('mock-report-map');
        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });

    it('widok listy: zero naruszeń axe (A/AA), te same filtry i działania', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <MemoryRouter>
                <PublicMapPage />
            </MemoryRouter>,
        );
        await screen.findByTestId('mock-report-map');

        // Przełącznik widoku — przechodzimy na listę dostępną z klawiatury
        await user.click(screen.getByRole('button', { name: 'Lista (dostępna z klawiatury)' }));
        expect(screen.getByRole('region', { name: 'Zgłoszenia — lista' })).toBeInTheDocument();

        // Te same dane: pozycje listy z tytułami (h3) i działaniem „Otwórz zgłoszenie”
        // (RouterLink → rola link, dostępna z klawiatury)
        expect(screen.getByRole('heading', { name: 'Dziura w jezdni na ul. Legnickiej' })).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: 'Otwórz zgłoszenie' })).toHaveLength(2);

        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});

// ===========================================================================
// 3) Strona główna
// ===========================================================================
vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        useNavigate: () => vi.fn(),
        useLocation: () => ({ pathname: '/', hash: '', search: '' }),
        useParams: () => ({ id: '1' }),
    };
});
vi.mock('../../components/Home/RecentReportsCarousel', () => ({
    default: () => <div data-testid="mock-carousel">Karuzela zgłoszeń</div>,
}));
vi.mock('../../components/Home/HomeCategoryChips', () => ({
    default: () => <div data-testid="mock-categories">Kategorie</div>,
}));
vi.mock('../../services/newsService', () => ({
    getWroclawNews: vi.fn().mockResolvedValue([
        { id: 'n1', title: 'Nowe wiadomości', description: 'Opis aktualności', link: 'https://example.com', pubDate: '2026-11-01', image: '' },
    ]),
}));

import HomePage from '../HomePage';

describe('A11y — Strona główna', () => {
    it('ma zero naruszeń axe (A/AA) i poprawną hierarchię nagłówków', async () => {
        const { container } = render(<HomePage />);
        await waitFor(() => expect(container.querySelectorAll('section').length).toBeGreaterThan(3));

        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});

// ===========================================================================
// 4) Formularz nowego zgłoszenia (kreator wieloetapowy)
// ===========================================================================
vi.mock('../../context/AuthContext', () => ({
    useAuth: () => ({ user: { id: 1, email: 'obywatel@test.pl' } }),
}));

import NewReportPage from '../NewReportPage';

describe('A11y — Nowe zgłoszenie (formularz)', () => {
    it('ma zero naruszeń axe (A/AA) na pierwszym kroku kreatora', async () => {
        const { container } = render(
            <BrowserRouter>
                <NewReportPage />
            </BrowserRouter>,
        );
        await screen.findByText(/Przedmiot wniosku/i);
        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});

// ===========================================================================
// 5) Karta zgłoszenia (strona szczegółów)
// ===========================================================================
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
    default: {
        get: vi.fn((url) => Promise.resolve({ data: url.includes('complaints/1') ? TEST_REPORT : [] })),
        post: vi.fn(() => Promise.resolve({ data: {} })),
    },
}));

import ReportDetailPage from '../ReportDetailPage';

describe('A11y — Karta zgłoszenia (szczegóły)', () => {
    it('ma zero naruszeń axe (A/AA)', async () => {
        const { container } = render(
            <MemoryRouter initialEntries={['/zgloszenie/1']}>
                <ReportDetailPage />
            </MemoryRouter>,
        );
        // Czekamy aż szczegóły zgłoszenia (h1 z tytułem) się załadują
        await screen.findByRole('heading', { name: 'Dziura w jezdni' }, { timeout: 4000 });
        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});

// ===========================================================================
// 6) Panel administracyjny
// ===========================================================================
vi.mock('react-hot-toast', () => ({
    default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../../services/adminService', () => ({
    adminService: {
        getAllReports: vi.fn().mockResolvedValue({
            content: [
                { id: 1, title: 'Dziura w jezdni', category: 'Drogi', status: 'NEW', statusLabel: 'Zgłoszone', statusColor: '#2196f3', createdAt: '2026-06-21', author: { firstName: 'Jan', email: 'jan@test.pl' }, assignedDepartment: null, urgent: false },
                { id: 2, title: 'Niedziałająca latarnia', category: 'Oświetlenie', status: 'IN_PROGRESS', statusLabel: 'W realizacji', statusColor: '#ff9800', createdAt: '2026-06-20', author: { firstName: 'Ala', email: 'ala@test.pl' }, assignedDepartment: 'ZDiUM', urgent: false },
            ],
            totalElements: 2,
            totalPages: 1,
        }),
        exportReportsCSV: vi.fn().mockResolvedValue(''),
        updateReportStatus: vi.fn().mockResolvedValue({}),
        updateReport: vi.fn().mockResolvedValue({}),
        getRoutingRules: vi.fn().mockResolvedValue([]),
        updateRoutingRules: vi.fn().mockResolvedValue({}),
        getDepartments: vi.fn().mockResolvedValue([]),
        createDepartment: vi.fn().mockResolvedValue({}),
        updateDepartment: vi.fn().mockResolvedValue({}),
        deleteDepartment: vi.fn().mockResolvedValue({}),
        getStats: vi.fn().mockResolvedValue({ total: 2, byStatus: [{ status: 'NEW', count: 1 }], byCategory: [] }),
        getUsers: vi.fn().mockResolvedValue([{ id: 1, email: 'jan@kowalski.pl', createdAt: '2026-01-01', reports: 3 }]),
        deleteUser: vi.fn().mockResolvedValue({}),
        generateDepartmentApiKey: vi.fn().mockResolvedValue({}),
        getReportById: vi.fn().mockResolvedValue({ author: null }),
    },
}));

vi.mock('../../services/communityService', () => ({
    communityService: {
        getModerationQueue: vi.fn().mockResolvedValue([]),
        getModerationLog: vi.fn().mockResolvedValue([]),
        getCommunityStats: vi.fn().mockResolvedValue(null),
        startConsultation: vi.fn().mockResolvedValue({}),
        getAssessment: vi.fn().mockResolvedValue(null),
    },
}));

vi.mock('../../services/categorySuggestionService', () => ({
    categorySuggestionService: {
        getAll: vi.fn().mockResolvedValue([]),
        getApproved: vi.fn().mockResolvedValue([]),
        subscribe: vi.fn(() => vi.fn()),
    },
}));

vi.mock('../../services/statsService', () => ({
    statsService: { getDistricts: vi.fn().mockResolvedValue([]) },
}));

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
    },
}));

import AdminPage from '../AdminPage';

describe('A11y — Panel administracyjny', () => {
    it('ma zero naruszeń axe (A/AA) na głównym widoku dashboardu', async () => {
        const { container } = render(
            <MemoryRouter initialEntries={['/admin']}>
                <AdminPage />
            </MemoryRouter>,
        );
        await screen.findByRole('heading', { name: /Panel Administracyjny/i });
        // Pozwól na doładowanie danych zakładki inicjatyw
        await new Promise((r) => setTimeout(r, 150));
        const results = await axe(container);
        expect(results).toHaveNoViolations();
    });
});
