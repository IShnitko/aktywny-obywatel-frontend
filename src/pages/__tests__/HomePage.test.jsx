// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import HomePage from '../HomePage';
import { useNavigate, useLocation } from 'react-router-dom';

// Mockowanie react-router-dom (HomePage korzysta z useLocation do kotwic)
vi.mock('react-router-dom', () => ({
    useNavigate: vi.fn(),
    useLocation: vi.fn()
}));

// Mockowanie karuzeli zgłoszeń (wywołuje API complaintService)
vi.mock('../../components/Home/RecentReportsCarousel', () => ({
    default: () => <div data-testid="mock-carousel">Karuzela zgłoszeń</div>
}));

// Mockowanie szybkich kategorii (korzysta z AuthContext)
vi.mock('../../components/Home/HomeCategoryChips', () => ({
    default: () => <div data-testid="mock-categories">Kategorie</div>
}));

describe('HomePage Component', () => {
    const mockNavigate = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        useNavigate.mockReturnValue(mockNavigate);
        useLocation.mockReturnValue({ pathname: '/', hash: '', search: '' });
    });

    it('renders hero, all landing sections and child modules', async () => {
        render(<HomePage />);

        // Hero: badge + CTA + karuzela + szybkie kategorie
        expect(screen.getByText('PORTAL MIESZKAŃCÓW WROCŁAWIA')).toBeInTheDocument();
        expect(screen.getByText('Zgłoś problem')).toBeInTheDocument();
        expect(screen.getByTestId('mock-carousel')).toBeInTheDocument();
        expect(screen.getByTestId('mock-categories')).toBeInTheDocument();

        // Sekcje landing page'a
        expect(screen.getByText('Efekty pracy platformy')).toBeInTheDocument();
        expect(screen.getByText('Zaproponuj pomysł na rozwój miasta')).toBeInTheDocument();
        expect(screen.getByText('Oceń pomysły mieszkańców')).toBeInTheDocument();
        expect(screen.getByText('Aktualne tematy problemowe')).toBeInTheDocument();
        expect(screen.getByText('Było / Stało się')).toBeInTheDocument();
        expect(screen.getByText('Potwierdzaj realizację pomysłów')).toBeInTheDocument();
        // Sekcja mapy jest lazy (Suspense) — czekamy na resolve chunka
        expect(await screen.findByText('Wyniki pracy na mapie', {}, { timeout: 8000 })).toBeInTheDocument();
        expect(screen.getByText('Ostatnie wiadomości portalu')).toBeInTheDocument();
    }, 15000); // timeout — lazy chunk mapy pod obciążeniem równoległych testów

    it('triggers navigation hook when the main CTA button is pressed', async () => {
        const user = userEvent.setup();
        render(<HomePage />);

        const reportBtn = screen.getByRole('button', { name: /Zgłoś problem/i });
        await user.click(reportBtn);

        expect(mockNavigate).toHaveBeenCalledWith('/nowe-zgloszenie');
    });

    it('links to the about anchor from the hero secondary link', () => {
        render(<HomePage />);

        const aboutLink = screen.getByRole('link', { name: /Czym jest Aktywny Obywatel/i });
        expect(aboutLink).toHaveAttribute('href', '#o-portalu');
    });
});
