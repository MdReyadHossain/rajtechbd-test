import { CoolingIncident } from '../../../types/coldchain.types';

export interface ITriggerCoolingFailurePayload {
    idempotencyKey: string;
    truckId: string;
    truckCode: string;
    currentTempC: number;
    actor?: string;
}

export interface IApproveRescuePlanPayload {
    incidentId: string;
    rescuePlanId: string;
    expectedVersion: number;
    dispatcherName: string;
}

export interface IIncidentsState {
    incidentList: {
        data: CoolingIncident[];
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    triggerCoolingFailure: {
        summaryText: string | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    approveRescuePlan: {
        approvingPlanId: string | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
}
