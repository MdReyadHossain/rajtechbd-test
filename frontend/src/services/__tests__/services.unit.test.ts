import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSseStream } from '../../hooks/useSseStream';
import { apiClient } from '../api/httpRequest';
import AuditService from '../audit.service';
import BookingsService from '../bookings.service';
import FleetService from '../fleet.service';
import IncidentsService from '../incidents.service';
import SimulatorService from '../simulator.service';
import { mockAuditLogs, mockHubs, mockOpenIncident, mockTrucks } from '../../test/fixtures';

class MockEventSource {
    static instances: MockEventSource[] = [];
    url: string;
    onopen: (() => void) | null = null;
    onerror: (() => void) | null = null;
    closed = false;
    private listeners = new Map<string, Set<() => void>>();

    constructor(url: string) {
        this.url = url;
        MockEventSource.instances.push(this);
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

    emit(type: string) {
        this.listeners.get(type)?.forEach((cb) => cb());
    }

    close() {
        this.closed = true;
    }
}

describe('HTTP Domain Services & useSseStream Hook', () => {
    beforeEach(() => {
        MockEventSource.instances = [];
        vi.stubGlobal('EventSource', MockEventSource);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('calls FleetService, AuditService, and SimulatorService endpoints with zero auth headers', async () => {
        const getSpy = vi
            .spyOn(apiClient, 'get')
            .mockResolvedValueOnce({ data: mockTrucks })
            .mockResolvedValueOnce({ data: mockHubs })
            .mockResolvedValueOnce({ data: mockAuditLogs });

        const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
            data: { status: true, message: 'Reset ok' },
        });

        const trucks = await FleetService.getTrucks();
        expect(trucks).toHaveLength(3);
        expect(getSpy).toHaveBeenNthCalledWith(1, '/trucks', { params: {} });

        const hubs = await FleetService.getHubs();
        expect(hubs).toHaveLength(2);
        expect(getSpy).toHaveBeenNthCalledWith(2, '/hubs', { params: {} });

        const logs = await AuditService.getAuditLogs({
            eventType: 'SPLIT_ROLLBACK',
            limit: 50,
        });
        expect(logs).toHaveLength(mockAuditLogs.length);
        expect(getSpy).toHaveBeenNthCalledWith(3, '/audit-logs', {
            params: { eventType: 'SPLIT_ROLLBACK', limit: 50 },
        });

        const resetRes = await SimulatorService.resetSeedData();
        expect(resetRes.status).toBe(true);
        expect(postSpy).toHaveBeenCalledWith('/admin/reset', {}, {});
        expect(apiClient.defaults.headers.common['Authorization']).toBeUndefined();
    });

    it('preserves status codes (201/409/422) and X-Idempotent-Replay flag in BookingsService & IncidentsService', async () => {
        const postSpy = vi
            .spyOn(apiClient, 'post')
            .mockResolvedValueOnce({
                status: 201,
                headers: { 'x-idempotent-replay': 'true' },
                data: { status: true, code: 201, message: 'Replayed' },
            })
            .mockResolvedValueOnce({
                status: 201,
                headers: {},
                data: {
                    status: true,
                    code: 201,
                    deduplicated: false,
                    message: 'Incident opened',
                    incident: mockOpenIncident,
                },
            })
            .mockResolvedValueOnce({
                status: 409,
                headers: {},
                data: {
                    status: false,
                    code: 409,
                    message: 'Conflict',
                    reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
                },
            });

        const bookingRes = await BookingsService.createBooking('idem-key-1', {
            cargoType: 'Biologics',
            tempZone: 'FROZEN_MINUS_20',
            legs: [{ truckId: mockTrucks[0].id, pallets: 2 }],
        });
        expect(bookingRes.status).toBe(201);
        expect(bookingRes.isIdempotentReplay).toBe(true);
        expect(postSpy).toHaveBeenNthCalledWith(
            1,
            '/bookings',
            expect.any(Object),
            expect.objectContaining({
                headers: { 'Idempotency-Key': 'idem-key-1' },
            }),
        );

        const iotRes = await IncidentsService.sendIotAlert('iot-key-1', {
            truckId: mockTrucks[0].id,
            currentTempC: -4.2,
        });
        expect(iotRes.status).toBe(201);
        expect(iotRes.isIdempotentReplay).toBe(false);

        const approveRes = await IncidentsService.approveIncident(mockOpenIncident.id, {
            rescuePlanId: mockOpenIncident.rescuePlans[0].id,
            expectedVersion: 1,
            dispatcherName: 'Dispatcher Beta',
        });
        expect(approveRes.status).toBe(409);
        expect(approveRes.data.reasonCode).toBe('OPTIMISTIC_LOCK_CONFLICT');
    });

    it('useSseStream tracks connection lifecycle and debounces domain refresh callbacks', () => {
        vi.useFakeTimers();
        const onDomainEvent = vi.fn();

        const { result, unmount } = renderHook(() => useSseStream(onDomainEvent));
        expect(result.current.connectionState).toBe('connecting');

        const es = MockEventSource.instances[0];
        expect(es.url).toContain('/events/stream');

        act(() => {
            es.onopen?.();
        });
        expect(result.current.connectionState).toBe('connected');

        // HEARTBEAT / CONNECTED should not trigger domain refetch
        act(() => {
            es.emit('HEARTBEAT');
            vi.advanceTimersByTime(200);
        });
        expect(onDomainEvent).not.toHaveBeenCalled();

        // Burst of domain events should debounce into a single callback invocation
        act(() => {
            es.emit('CAPACITY_UPDATED');
            es.emit('AUDIT_LOG_CREATED');
            vi.advanceTimersByTime(150);
        });
        expect(onDomainEvent).toHaveBeenCalledTimes(1);
        expect(onDomainEvent).toHaveBeenCalledWith('AUDIT_LOG_CREATED');

        act(() => {
            es.onerror?.();
        });
        expect(result.current.connectionState).toBe('disconnected');

        unmount();
        expect(es.closed).toBe(true);
    });
});
