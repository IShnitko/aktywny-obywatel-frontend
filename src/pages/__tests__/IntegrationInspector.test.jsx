// @vitest-environment jsdom
// Test Fazy 5: Live Integration Inspector — przycisk „Testuj połączenie"
// (POST /api/admin/institutions/{id}/test-connection, SSRF-guard po stronie API)
// oraz kanoniczny rejestr dostarczeń delivery/delivery_attempt z rozliczeniem prób.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import IntegrationInspector from '../admin/IntegrationInspector';
import { ThemeProvider, createTheme } from '@mui/material';

vi.mock('react-hot-toast', () => ({
    default: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

// Dane testowe via vi.hoisted — fabryka vi.mock jest hoistowana ponad deklaracje
const { SIMULATOR_STATE, DELIVERIES } = vi.hoisted(() => ({
    SIMULATOR_STATE: [
        { code: 'ZZM', name: 'Zarząd Zieleni Miejskiej we Wrocławiu', channel: 'REST_PUSH', mode: 'ONLINE', departmentId: 2 },
        { code: 'MPK', name: 'Miejskie Przedsiębiorstwo Komunikacyjne we Wrocławiu', channel: 'EMAIL', mode: 'ONLINE', departmentId: 6 },
    ],
    DELIVERIES: [
        {
            id: 1, complaintId: 9, institutionCode: 'ZZM',
            institutionName: 'Zarząd Zieleni Miejskiej we Wrocławiu',
            channel: 'REST_PUSH', adapter: 'REST_PUSH', status: 'DELIVERED',
            attempts: 3, idempotencyKey: 'idem-complaint-9-zzm', externalRef: null,
            attemptsLog: [
                { attemptNo: 1, outcome: 'FAILED', statusCode: 503, detail: 'HTTP 503' },
                { attemptNo: 2, outcome: 'FAILED', statusCode: 503, detail: 'HTTP 503' },
                { attemptNo: 3, outcome: 'SUCCESS', statusCode: 200, detail: 'HTTP 200' },
            ],
        },
    ],
}));

vi.mock('../../services/integrationApi', () => ({
    integrationApi: {
        getSimulator: vi.fn().mockResolvedValue(SIMULATOR_STATE),
        getOutbox: vi.fn().mockResolvedValue([]),
        getInboundLog: vi.fn().mockResolvedValue([]),
        getDeliveries: vi.fn().mockResolvedValue(DELIVERIES),
        setMode: vi.fn(),
        getExternalInbox: vi.fn().mockResolvedValue([]),
        sendExternalStatus: vi.fn(),
        pullComplaints: vi.fn().mockResolvedValue([]),
        pushStatusByApiKey: vi.fn(),
        testConnection: vi.fn(),
    },
}));

import { integrationApi } from '../../services/integrationApi';
import toast from 'react-hot-toast';

const renderInspector = () => render(
    <ThemeProvider theme={createTheme()}>
        <IntegrationInspector />
    </ThemeProvider>,
);

beforeEach(() => {
    vi.clearAllMocks();
    integrationApi.getSimulator.mockResolvedValue(SIMULATOR_STATE);
    integrationApi.getDeliveries.mockResolvedValue(DELIVERIES);
    integrationApi.testConnection.mockResolvedValue({
        ok: true, reachable: true, authValid: true, httpStatus: 200,
        latencyMs: 23, target: 'http://localhost:8080/external-simulator/institutions/zzm/inbox',
        message: 'Połączenie OK',
    });
});

describe('IntegrationInspector — Faza 5 (Testuj połączenie + rejestr delivery)', () => {
    it('renderuje przycisk „Testuj połączenie" dla każdej instytucji', async () => {
        renderInspector();
        const buttons = await screen.findAllByRole('button', { name: /Testuj połączenie/ });
        expect(buttons).toHaveLength(2); // ZZM + MPK
    });

    it('wywołuje POST /api/admin/institutions/{id}/test-connection i pokazuje wynik OK', async () => {
        const user = userEvent.setup();
        renderInspector();
        const buttons = await screen.findAllByRole('button', { name: /Testuj połączenie/ });

        await user.click(buttons[0]);

        await waitFor(() => {
            expect(integrationApi.testConnection).toHaveBeenCalledWith(2);
        });
        await waitFor(() => {
            expect(toast.success).toHaveBeenCalledWith('ZZM: połączenie OK');
        });
        // Etykieta wyniku: OK + latencja
        await waitFor(() => {
            expect(screen.getByText('OK · 23 ms')).toBeInTheDocument();
        });
    });

    it('pokazuje odrzuconą autoryzację (401/403) jako nieudany test', async () => {
        integrationApi.testConnection.mockResolvedValue({
            ok: false, reachable: true, authValid: false, httpStatus: 401,
            latencyMs: 11, target: 'http://localhost:8080/inbox',
            message: 'Autoryzacja ODRZUCONA',
        });
        const user = userEvent.setup();
        renderInspector();
        const buttons = await screen.findAllByRole('button', { name: /Testuj połączenie/ });

        await user.click(buttons[0]);

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith('ZZM: test nieudany (szczegóły w etykiecie)');
        });
        await waitFor(() => {
            expect(screen.getByText('401/403')).toBeInTheDocument();
        });
    });

    it('obsługuje błąd API testu połączenia', async () => {
        integrationApi.testConnection.mockRejectedValue(new Error('network down'));
        const user = userEvent.setup();
        renderInspector();
        const buttons = await screen.findAllByRole('button', { name: /Testuj połączenie/ });

        await user.click(buttons[0]);

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith('Nie udało się wykonać testu połączenia');
        });
    });

    it('renderuje kanoniczny rejestr dostarczeń z rozliczeniem prób (delivery_attempt)', async () => {
        renderInspector();

        // Sekcja rejestrów delivery: instytucja + adapter + status + ostatnia próba
        await waitFor(() => {
            expect(screen.getByText(/Rejestr dostarczeń — odporny pipeline/)).toBeInTheDocument();
        });
        // „ZZM" występuje w konsoli chaosu i w rejestrze delivery
        expect(screen.getAllByText('ZZM').length).toBeGreaterThanOrEqual(2);
        expect(screen.getByText(/REST_PUSH · REST_PUSH/)).toBeInTheDocument();
        // Ostatnia próba (attemptNo 3): SUCCESS (200)
        expect(screen.getByText(/SUCCESS \(200\)/)).toBeInTheDocument();
        // Liczba prób z delivery (3 rozliczone próby Retry)
        expect(screen.getByText('3')).toBeInTheDocument();
    });
});
