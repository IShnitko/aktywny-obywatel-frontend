import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import TematyPage from '../TematyPage';

// Nowa wersja strony korzysta z otwartych statystyk (/api/stats/categories)
// i siatki kafelków z ikonami tematycznymi.
vi.mock('../../config/api', () => ({
    default: {
        get: vi.fn(() => Promise.resolve({
            data: [
                { category: 'roads', total: 12, resolved: 4, resolutionRate: 33 },
                { category: 'greenery', total: 5, resolved: 5, resolutionRate: 100 },
            ],
        })),
        post: vi.fn(() => Promise.resolve({ data: {} })),
    },
}));

vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal();
    return { ...actual, useNavigate: () => vi.fn() };
});

describe('TematyPage Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('wyświetla nagłówek i opis strony tematów', async () => {
        render(<TematyPage />);
        expect(screen.getByText('Tematy zgłoszeń')).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.getByText(/Statystyki kategorii z realnych zgłoszeń/i)).toBeInTheDocument();
        });
    });

    it('renderuje kafelki kategorii z danymi z API (liczba zgłoszeń i rozwiązanych)', async () => {
        render(<TematyPage />);
        // Etykiety kategorii z BACKEND_CATEGORY_TO_LABEL
        await waitFor(() => {
            expect(screen.getByText('Drogi i ulice')).toBeInTheDocument();
            expect(screen.getByText('Zieleń i parki')).toBeInTheDocument();
        });
        // Liczniki z realnych agregacji (odświeżony kafel bez znaku ✓)
        expect(screen.getByText('12 zgłoszeń · 4 rozwiązanych')).toBeInTheDocument();
        expect(screen.getByText('5 zgłoszeń · 5 rozwiązanych')).toBeInTheDocument();
        // Udostępnienie rozwiązanych jako chip na kafelku
        expect(screen.getByText('33% rozwiązanych')).toBeInTheDocument();
        expect(screen.getByText('100% rozwiązanych')).toBeInTheDocument();
    });
});
