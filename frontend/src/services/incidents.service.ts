import {
    ApiCallResult,
    ApproveIncidentResponseBody,
    CoolingIncident,
    IotAlertResponseBody,
} from '../types/coldchain.types';
import httpRequest from './api/httpRequest';

export const IncidentsService = {
    getIncidents(): Promise<CoolingIncident[]> {
        return httpRequest.get<CoolingIncident[]>('/incidents');
    },

    sendIotAlert(
        idempotencyKey: string,
        payload: {
            truckId: string;
            currentTempC: number;
            alertType?: 'COOLING_FAILURE' | 'SEVERE_DELAY' | 'BREAKDOWN';
            remainingSpoilageMinutes?: number;
            actor?: string;
        },
    ): Promise<ApiCallResult<IotAlertResponseBody>> {
        return httpRequest.postWithMeta<IotAlertResponseBody>('/iot/alerts', payload, {
            'Idempotency-Key': idempotencyKey,
        });
    },

    approveIncident(
        incidentId: string,
        payload: {
            rescuePlanId: string;
            expectedVersion: number;
            dispatcherName: string;
        },
    ): Promise<ApiCallResult<ApproveIncidentResponseBody>> {
        return httpRequest.postWithMeta<ApproveIncidentResponseBody>(
            `/incidents/${incidentId}/approve`,
            payload,
        );
    },
};

export default IncidentsService;
