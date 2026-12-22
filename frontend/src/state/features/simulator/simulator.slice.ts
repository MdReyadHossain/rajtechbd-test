import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
    FlashSurgeSummary,
    OverrideRaceSummary,
    RetryStormSummary,
} from '../../../types/coldchain.types';
import {
    IRunFlashSurgePayload,
    IRunOverrideRacePayload,
    IRunRetryStormPayload,
    ISimulatorState,
} from './simulator.interface';

const initialState: ISimulatorState = {
    resetSeed: {
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    flashSurge: {
        result: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    retryStorm: {
        result: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    overrideRace: {
        result: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
};

const simulatorSlice = createSlice({
    name: 'simulator',
    initialState,
    reducers: {
        // Reset Seed Data API (base, success, failed, reset)
        resetSeedData: (state) => {
            state.resetSeed.isLoading = true;
            state.resetSeed.isError = false;
            state.resetSeed.isSuccess = false;
            state.resetSeed.errorMessage = '';
        },
        resetSeedDataSuccess: (state) => {
            state.resetSeed.isLoading = false;
            state.resetSeed.isSuccess = true;
            state.resetSeed.isError = false;
            state.flashSurge.result = null;
            state.retryStorm.result = null;
            state.overrideRace.result = null;
        },
        resetSeedDataFailed: (state, action: PayloadAction<string>) => {
            state.resetSeed.isLoading = false;
            state.resetSeed.isSuccess = false;
            state.resetSeed.isError = true;
            state.resetSeed.errorMessage = action.payload;
        },
        resetResetSeedData: (state) => {
            state.resetSeed = { ...initialState.resetSeed };
        },

        // Scenario 1: Flash-Surge & Split-Booking (base, success, failed, reset)
        runFlashSurge: (state, _action: PayloadAction<IRunFlashSurgePayload>) => {
            state.flashSurge.isLoading = true;
            state.flashSurge.isError = false;
            state.flashSurge.isSuccess = false;
            state.flashSurge.errorMessage = '';
        },
        runFlashSurgeSuccess: (state, action: PayloadAction<FlashSurgeSummary>) => {
            state.flashSurge.result = action.payload;
            state.flashSurge.isLoading = false;
            state.flashSurge.isSuccess = true;
            state.flashSurge.isError = false;
        },
        runFlashSurgeFailed: (state, action: PayloadAction<string>) => {
            state.flashSurge.isLoading = false;
            state.flashSurge.isSuccess = false;
            state.flashSurge.isError = true;
            state.flashSurge.errorMessage = action.payload;
        },
        resetRunFlashSurge: (state) => {
            state.flashSurge = { ...initialState.flashSurge };
        },

        // Scenario 2: ERP & IoT Retry Storm (base, success, failed, reset)
        runRetryStorm: (state, _action: PayloadAction<IRunRetryStormPayload>) => {
            state.retryStorm.isLoading = true;
            state.retryStorm.isError = false;
            state.retryStorm.isSuccess = false;
            state.retryStorm.errorMessage = '';
        },
        runRetryStormSuccess: (state, action: PayloadAction<RetryStormSummary>) => {
            state.retryStorm.result = action.payload;
            state.retryStorm.isLoading = false;
            state.retryStorm.isSuccess = true;
            state.retryStorm.isError = false;
        },
        runRetryStormFailed: (state, action: PayloadAction<string>) => {
            state.retryStorm.isLoading = false;
            state.retryStorm.isSuccess = false;
            state.retryStorm.isError = true;
            state.retryStorm.errorMessage = action.payload;
        },
        resetRunRetryStorm: (state) => {
            state.retryStorm = { ...initialState.retryStorm };
        },

        // Scenario 4: Simultaneous Dispatcher Override Race (base, success, failed, reset)
        runOverrideRace: (
            state,
            _action: PayloadAction<IRunOverrideRacePayload>,
        ) => {
            state.overrideRace.isLoading = true;
            state.overrideRace.isError = false;
            state.overrideRace.isSuccess = false;
            state.overrideRace.errorMessage = '';
        },
        runOverrideRaceSuccess: (
            state,
            action: PayloadAction<OverrideRaceSummary>,
        ) => {
            state.overrideRace.result = action.payload;
            state.overrideRace.isLoading = false;
            state.overrideRace.isSuccess = true;
            state.overrideRace.isError = false;
        },
        runOverrideRaceFailed: (state, action: PayloadAction<string>) => {
            state.overrideRace.isLoading = false;
            state.overrideRace.isSuccess = false;
            state.overrideRace.isError = true;
            state.overrideRace.errorMessage = action.payload;
        },
        resetRunOverrideRace: (state) => {
            state.overrideRace = { ...initialState.overrideRace };
        },
    },
});

export const {
    resetSeedData,
    resetSeedDataSuccess,
    resetSeedDataFailed,
    resetResetSeedData,
    runFlashSurge,
    runFlashSurgeSuccess,
    runFlashSurgeFailed,
    resetRunFlashSurge,
    runRetryStorm,
    runRetryStormSuccess,
    runRetryStormFailed,
    resetRunRetryStorm,
    runOverrideRace,
    runOverrideRaceSuccess,
    runOverrideRaceFailed,
    resetRunOverrideRace,
} = simulatorSlice.actions;

export default simulatorSlice.reducer;
