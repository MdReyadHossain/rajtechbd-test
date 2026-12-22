import { RootState } from '../../store';

export const selectSimulatorState = (state: RootState) => state.simulator;
export const selectResetSeedLoading = (state: RootState) =>
    state.simulator.resetSeed.isLoading;
export const selectFlashSurgeResult = (state: RootState) =>
    state.simulator.flashSurge.result;
export const selectFlashSurgeLoading = (state: RootState) =>
    state.simulator.flashSurge.isLoading;
export const selectRetryStormResult = (state: RootState) =>
    state.simulator.retryStorm.result;
export const selectRetryStormLoading = (state: RootState) =>
    state.simulator.retryStorm.isLoading;
export const selectOverrideRaceResult = (state: RootState) =>
    state.simulator.overrideRace.result;
export const selectOverrideRaceLoading = (state: RootState) =>
    state.simulator.overrideRace.isLoading;
