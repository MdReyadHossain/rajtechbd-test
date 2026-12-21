import {
    ApiCallResult,
    ApproveIncidentResponseBody,
    AuditLog,
    BookingResponseBody,
    CoolingIncident,
    CreateBookingPayload,
    Hub,
    IotAlertResponseBody,
    Truck,
} from '../../types/coldchain.types';
import { apiClient } from './httpRequest';

export async function getTrucks(): Promise<Truck[]> {
    const res = await apiClient.get<Truck[]>('/trucks');
    return res.data;
}

export async function getHubs(): Promise<Hub[]> {
    const res = await apiClient.get<Hub[]>('/hubs');
    return res.data;
}

export async function getIncidents(): Promise<CoolingIncident[]> {
    const res = await apiClient.get<CoolingIncident[]>('/incidents');
    return res.data;
}

export async function getAuditLogs(
    eventType?: string,
    limit = 150,
): Promise<AuditLog[]> {
    const params: Record<string, string | number> = { limit };
    if (eventType && eventType !== 'ALL') {
        params.eventType = eventType;
    }
    const res = await apiClient.get<AuditLog[]>('/audit-logs', { params });
    return res.data;
}

export async function createBooking(
    idempotencyKey: string,
    payload: CreateBookingPayload,
): Promise<ApiCallResult<BookingResponseBody>> {
    const res = await apiClient.post<BookingResponseBody>('/bookings', payload, {
        headers: {
            'Idempotency-Key': idempotencyKey,
        },
        validateStatus: () => true,
    });

    const replayHeader = String(res.headers['x-idempotent-replay'] ?? '').toLowerCase();
    return {
        status: res.status,
        data: res.data,
        isIdempotentReplay: replayHeader === 'true',
    };
}

export async function sendIotAlert(
    idempotencyKey: string,
    payload: {
        truckId: string;
        currentTempC: number;
        alertType?: 'COOLING_FAILURE';
        remainingSpoilageMinutes?: number;
        actor?: string;
    },
): Promise<ApiCallResult<IotAlertResponseBody>> {
    const res = await apiClient.post<IotAlertResponseBody>('/iot/alerts', payload, {
        headers: {
            'Idempotency-Key': idempotencyKey,
        },
        validateStatus: () => true,
    });

    const replayHeader = String(res.headers['x-idempotent-replay'] ?? '').toLowerCase();
    return {
        status: res.status,
        data: res.data,
        isIdempotentReplay: replayHeader === 'true',
    };
}

export async function approveIncident(
    incidentId: string,
    payload: {
        rescuePlanId: string;
        expectedVersion: number;
        dispatcherName: string;
    },
): Promise<ApiCallResult<ApproveIncidentResponseBody>> {
    const res = await apiClient.post<ApproveIncidentResponseBody>(
        `/incidents/${incidentId}/approve`,
        payload,
        {
            validateStatus: () => true,
        },
    );

    return {
        status: res.status,
        data: res.data,
        isIdempotentReplay: false,
    };
}

export async function resetSeedData(): Promise<{
    status: boolean;
    message: string;
    summary: {
        seeded: boolean;
        hubs: number;
        trucks: number;
        shipments: number;
        allocations: number;
        auditLogs: number;
    };
}> {
    const res = await apiClient.post('/admin/reset');
    return res.data;
}
