import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import AuditService from '../services/audit.service';
import BookingsService from '../services/bookings.service';
import FleetService from '../services/fleet.service';
import IncidentsService from '../services/incidents.service';
import SimulatorService from '../services/simulator.service';
import {
    extractAllUiCopy,
    mockAuditLogs,
    mockHubs,
    mockOpenIncident,
    mockTrucks,
    renderWithProviders,
} from '../test/fixtures';
import { CoolingIncident } from '../types/coldchain.types';
import { findDevTextViolations } from '../utils/uiFormatters';

class IntegrationMockEventSource {
    static latest: IntegrationMockEventSource | null = null;
    onopen: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private listeners = new Map<string, Set<() => void>>();

    constructor(_url: string) {
        IntegrationMockEventSource.latest = this;
        queueMicrotask(() => {
            this.onopen?.();
        });
    }

    addEventListener(type: string, cb: () => void) {
        if (!this.listeners.has(type)) {
            this.listeners.set(type, new Set());
        }
        this.listeners.get(type)!.add(cb);
    }

    removeEventListener(type: string, cb: () => void) {
        this.listeners.get(type)?.delete(cb);
    }

    close() {
        // noop
    }
}

describe('Full Frontend Integration — Redux Store + Sagas + Operations Console Workflows', () => {
    let currentIncidents: CoolingIncident[];

    beforeEach(() => {
        currentIncidents = [];
        vi.stubGlobal('EventSource', IntegrationMockEventSource);

        vi.spyOn(FleetService, 'getHubs').mockResolvedValue(mockHubs);
        vi.spyOn(FleetService, 'getTrucks').mockResolvedValue(mockTrucks);
        vi.spyOn(IncidentsService, 'getIncidents').mockImplementation(async () => [
            ...currentIncidents,
        ]);
        vi.spyOn(AuditService, 'getAuditLogs').mockResolvedValue(mockAuditLogs);
        vi.spyOn(SimulatorService, 'resetSeedData').mockImplementation(async () => {
            currentIncidents = [];
            return {
                status: true,
                message: 'Database cleanly reset and re-seeded.',
                summary: {
                    seeded: true,
                    hubs: 4,
                    trucks: 8,
                    shipments: 3,
                    allocations: 3,
                    auditLogs: 1,
                },
            };
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('hydrates console via Redux-Saga, connects live SSE, runs all 4 scenarios, and maintains zero dev text', async () => {
        // Scenario 1 & 2 mock responses
        let bookingCallIndex = 0;
        vi.spyOn(BookingsService, 'createBooking').mockImplementation(async (key) => {
            bookingCallIndex++;
            if (key.startsWith('sim2-retry-storm-')) {
                const isFirst = bookingCallIndex === 51;
                return {
                    status: 201,
                    isIdempotentReplay: !isFirst,
                    data: {
                        status: true,
                        code: 201,
                        message: 'Shipment booking confirmed',
                    },
                };
            }
            const ok = bookingCallIndex <= 4;
            return {
                status: ok ? 201 : 409,
                isIdempotentReplay: false,
                data: {
                    status: ok,
                    code: ok ? 201 : 409,
                    rolledBack: !ok,
                    reasonCode: ok ? undefined : 'INSUFFICIENT_CAPACITY',
                    message: ok
                        ? 'Split-shipment booking confirmed atomically'
                        : 'Insufficient capacity on TRK-FRZ-01: requested 2, available 0',
                },
            };
        });

        vi.spyOn(IncidentsService, 'sendIotAlert').mockImplementation(async () => {
            currentIncidents = [mockOpenIncident];
            return {
                status: 201,
                isIdempotentReplay: false,
                data: {
                    status: true,
                    code: 201,
                    deduplicated: false,
                    message: 'Incident opened',
                    incident: mockOpenIncident,
                },
            };
        });

        let approveCount = 0;
        vi.spyOn(IncidentsService, 'approveIncident').mockImplementation(async () => {
            approveCount++;
            if (approveCount === 1) {
                currentIncidents = [
                    {
                        ...mockOpenIncident,
                        status: 'RESOLVED',
                        version: 2,
                        approvedBy: 'Dispatcher Alpha',
                        approvedPlanId: mockOpenIncident.rescuePlans[0].id,
                    },
                ];
                return {
                    status: 200,
                    isIdempotentReplay: false,
                    data: {
                        status: true,
                        code: 200,
                        previousVersion: 1,
                        newVersion: 2,
                        dispatcherName: 'Dispatcher Alpha',
                        message: 'Rescue plan approved by Dispatcher Alpha (Rev 1 → 2)',
                    },
                };
            }
            return {
                status: 409,
                isIdempotentReplay: false,
                data: {
                    status: false,
                    code: 409,
                    reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
                    currentVersion: 2,
                    message:
                        'Conflict: incident was already updated by Dispatcher Alpha (Rev 2, status: Resolved)',
                },
            };
        });

        renderWithProviders(<App />, { runSagas: true });

        // 1. Wait for initial hydration & SSE connection
        await waitFor(() => {
            expect(screen.getByText('Connected (Live)')).toBeInTheDocument();
            expect(screen.getByText('TRK-FRZ-01')).toBeInTheDocument();
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // 2. Run Scenario 1 (50-Request Flash Surge)
        fireEvent.click(screen.getByTestId('btn-sim-1'));
        await waitFor(() => {
            expect(screen.getByTestId('sim-1-result')).toHaveTextContent(
                'Confirmed: 4 | Atomic Rollbacks: 46 | Oversold: 0',
            );
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // 3. Run Scenario 2 (20x Duplicate Retry Storm)
        bookingCallIndex = 50;
        fireEvent.click(screen.getByTestId('btn-sim-2'));
        await waitFor(() => {
            expect(screen.getByTestId('sim-2-result')).toHaveTextContent(
                'Executed Once: 1 | Safe Replays: 19 | Double-Booked: 0',
            );
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // 4. Run Scenario 3 (Trigger Mid-Route Cooling Failure)
        fireEvent.click(screen.getByTestId('btn-sim-3'));
        await waitFor(() => {
            expect(screen.getByTestId('sim-3-result')).toHaveTextContent(
                'Cooling Failure',
            );
            expect(screen.getByText('Plan #1')).toBeInTheDocument();
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // 5. Run Scenario 4 (Simultaneous Dispatcher Override Race)
        fireEvent.click(screen.getByTestId('btn-sim-4'));
        await waitFor(() => {
            expect(screen.getByTestId('sim-4-result')).toHaveTextContent(
                'Approved: Dispatcher Alpha (Rev 1 → 2) | Blocked: Dispatcher Beta (Conflict Rejected)',
            );
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // 6. Filter Audit Trail & Reset Seed Data
        fireEvent.click(screen.getByTestId('audit-filter-OVERRIDE_CONFLICT_REJECTED'));
        expect(screen.getByText('Competing Approval Rejected (1)')).toBeInTheDocument();

        fireEvent.click(screen.getByTestId('btn-reset-seed'));
        await waitFor(() => {
            expect(screen.queryByTestId('sim-1-result')).not.toBeInTheDocument();
            expect(screen.getByText('No active cooling emergencies')).toBeInTheDocument();
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('executes Manual Single/Split-Booking Drawer reservation and duplicate key replay workflow end-to-end', async () => {
        const seenKeys = new Set<string>();
        vi.spyOn(BookingsService, 'createBooking').mockImplementation(async (key) => {
            const replayed = seenKeys.has(key);
            seenKeys.add(key);
            return {
                status: 201,
                isIdempotentReplay: replayed,
                data: {
                    status: true,
                    code: 201,
                    message: 'Split-shipment booking confirmed atomically',
                },
            };
        });

        renderWithProviders(<App />, { runSagas: true });

        await waitFor(() => {
            expect(screen.getByText('TRK-FRZ-01')).toBeInTheDocument();
        });

        // Open drawer from truck card "Book slots" button
        fireEvent.click(screen.getByTestId('btn-book-truck-TRK-FRZ-01'));
        await waitFor(() => {
            expect(screen.getByTestId('manual-booking-drawer')).toBeInTheDocument();
        });

        // Toggle second split leg and submit
        fireEvent.click(screen.getByTestId('drawer-enable-split-checkbox'));
        fireEvent.click(screen.getByTestId('btn-confirm-booking'));

        await waitFor(() => {
            expect(screen.getByTestId('drawer-booking-result')).toHaveTextContent(
                'Booking Confirmed',
            );
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);

        // Click "Reuse last key" and submit again -> verifies Safe Replay!
        fireEvent.click(screen.getByTestId('btn-drawer-reuse-key'));
        fireEvent.click(screen.getByTestId('btn-confirm-booking'));

        await waitFor(() => {
            expect(screen.getByTestId('drawer-booking-result')).toHaveTextContent(
                'Duplicate Request Replayed',
            );
            expect(screen.getByTestId('drawer-booking-result')).toHaveTextContent(
                'Safe Replay',
            );
        });
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });
});
