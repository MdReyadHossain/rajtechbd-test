import {
    CoolingIncident,
    FlashSurgeSummary,
    OverrideRaceSummary,
    RetryStormSummary,
    Truck,
} from '../../../types/coldchain.types';

export interface IRunFlashSurgePayload {
    trucks: Truck[];
}

export interface IRunRetryStormPayload {
    trucks: Truck[];
}

export interface IRunOverrideRacePayload {
    incident: CoolingIncident;
}

export interface ISimulatorState {
    resetSeed: {
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    flashSurge: {
        result: FlashSurgeSummary | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    retryStorm: {
        result: RetryStormSummary | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    overrideRace: {
        result: OverrideRaceSummary | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
}
