import { describe, expect, it } from 'vitest';
import {
    mockAuditLogs,
    mockHubs,
    mockOpenIncident,
    mockTrucks,
} from '../../test/fixtures';
import rootReducer from '../rootReducer';
import {
    selectAuditEventFilter,
    selectAuditLogList,
} from '../features/audit/audit.selector';
import {
    getAuditLogList,
    getAuditLogListFailed,
    getAuditLogListSuccess,
    resetGetAuditLogList,
    setAuditEventFilter,
} from '../features/audit/audit.slice';
import {
    selectCreateBookingLoading,
    selectCreateBookingResult,
    selectLastBookingIdempotencyKey,
} from '../features/bookings/bookings.selector';
import {
    createBooking,
    createBookingFailed,
    createBookingSuccess,
    resetCreateBooking,
} from '../features/bookings/bookings.slice';
import {
    selectTruckList,
    selectTruckListLoading,
} from '../features/fleet/fleet.selector';
import {
    getHubList,
    getHubListFailed,
    getHubListSuccess,
    getTruckList,
    getTruckListFailed,
    getTruckListSuccess,
    resetGetHubList,
    resetGetTruckList,
} from '../features/fleet/fleet.slice';
import {
    selectApprovingPlanId,
    selectCoolingFailureLoading,
    selectCoolingFailureSummary,
    selectIncidentList,
    selectOpenIncident,
} from '../features/incidents/incidents.selector';
import {
    approveRescuePlan,
    approveRescuePlanFailed,
    approveRescuePlanSuccess,
    getIncidentList,
    getIncidentListFailed,
    getIncidentListSuccess,
    resetApproveRescuePlan,
    resetGetIncidentList,
    resetTriggerCoolingFailure,
    triggerCoolingFailure,
    triggerCoolingFailureFailed,
    triggerCoolingFailureSuccess,
} from '../features/incidents/incidents.slice';
import {
    selectFlashSurgeLoading,
    selectFlashSurgeResult,
    selectOverrideRaceLoading,
    selectOverrideRaceResult,
    selectResetSeedLoading,
    selectRetryStormLoading,
    selectRetryStormResult,
} from '../features/simulator/simulator.selector';
import {
    resetResetSeedData,
    resetRunFlashSurge,
    resetRunOverrideRace,
    resetRunRetryStorm,
    resetSeedData,
    resetSeedDataFailed,
    resetSeedDataSuccess,
    runFlashSurge,
    runFlashSurgeFailed,
    runFlashSurgeSuccess,
    runOverrideRace,
    runOverrideRaceFailed,
    runOverrideRaceSuccess,
    runRetryStorm,
    runRetryStormFailed,
    runRetryStormSuccess,
} from '../features/simulator/simulator.slice';
import { selectSnackbarItems } from '../features/snackbar/snackbar.selector';
import {
    dismissSnackbar,
    resetSnackbar,
    showErrorSnackbar,
    showInfoSnackbar,
    showSuccessSnackbar,
    showWarningSnackbar,
} from '../features/snackbar/snackbar.slice';

describe('Redux Slices & Selectors (4-Action Base/Success/Failed/Reset Pattern)', () => {
    it('manages fleet slice truckList and hubList state transitions', () => {
        let state = rootReducer(undefined, { type: '@@INIT' });

        state = rootReducer(state, getTruckList());
        expect(selectTruckListLoading(state)).toBe(true);

        state = rootReducer(state, getTruckListSuccess(mockTrucks));
        expect(selectTruckListLoading(state)).toBe(false);
        expect(selectTruckList(state)).toHaveLength(3);

        state = rootReducer(state, getTruckListFailed('Network timeout'));
        expect(state.fleet.truckList.isError).toBe(true);
        expect(state.fleet.truckList.errorMessage).toBe('Network timeout');

        state = rootReducer(state, resetGetTruckList());
        expect(selectTruckList(state)).toEqual([]);

        state = rootReducer(state, getHubList());
        expect(state.fleet.hubList.isLoading).toBe(true);
        state = rootReducer(state, getHubListSuccess(mockHubs));
        expect(state.fleet.hubList.data).toHaveLength(2);
        state = rootReducer(state, getHubListFailed('Hub error'));
        expect(state.fleet.hubList.isError).toBe(true);
        state = rootReducer(state, resetGetHubList());
        expect(state.fleet.hubList.data).toEqual([]);
    });

    it('manages bookings slice createBooking lifecycle and remembers lastKey across resets', () => {
        let state = rootReducer(undefined, { type: '@@INIT' });

        state = rootReducer(
            state,
            createBooking({
                idempotencyKey: 'key-123',
                payload: {
                    cargoType: 'Biologics',
                    tempZone: 'FROZEN_MINUS_20',
                    legs: [{ truckId: mockTrucks[0].id, pallets: 2 }],
                },
            }),
        );
        expect(selectCreateBookingLoading(state)).toBe(true);
        expect(selectLastBookingIdempotencyKey(state)).toBe('key-123');

        state = rootReducer(
            state,
            createBookingSuccess({
                status: 201,
                isIdempotentReplay: false,
                data: { status: true, code: 201, message: 'Shipment booking confirmed' },
            }),
        );
        expect(selectCreateBookingLoading(state)).toBe(false);
        expect(selectCreateBookingResult(state)?.status).toBe(201);

        state = rootReducer(state, resetCreateBooking());
        expect(selectCreateBookingResult(state)).toBeNull();
        expect(selectLastBookingIdempotencyKey(state)).toBe('key-123');

        state = rootReducer(
            state,
            createBookingFailed({
                message: 'Capacity exceeded',
                result: {
                    status: 409,
                    isIdempotentReplay: false,
                    data: {
                        status: false,
                        code: 409,
                        message: 'Capacity exceeded',
                        rolledBack: true,
                    },
                },
            }),
        );
        expect(state.bookings.createBooking.isError).toBe(true);
        expect(selectCreateBookingResult(state)?.data.rolledBack).toBe(true);
    });

    it('manages incidents slice list, cooling failure trigger, and rescue plan approval states', () => {
        let state = rootReducer(undefined, { type: '@@INIT' });

        state = rootReducer(state, getIncidentList());
        state = rootReducer(state, getIncidentListSuccess([mockOpenIncident]));
        expect(selectIncidentList(state)).toHaveLength(1);
        expect(selectOpenIncident(state)?.id).toBe(mockOpenIncident.id);

        state = rootReducer(state, getIncidentListFailed('Sync error'));
        expect(state.incidents.incidentList.isError).toBe(true);
        state = rootReducer(state, resetGetIncidentList());
        expect(selectIncidentList(state)).toEqual([]);

        state = rootReducer(
            state,
            triggerCoolingFailure({
                idempotencyKey: 'iot-1',
                truckId: mockTrucks[0].id,
                truckCode: 'TRK-FRZ-01',
                currentTempC: -4.2,
            }),
        );
        expect(selectCoolingFailureLoading(state)).toBe(true);
        state = rootReducer(
            state,
            triggerCoolingFailureSuccess('TRK-FRZ-01 flagged Cooling Failure'),
        );
        expect(selectCoolingFailureSummary(state)).toContain('Cooling Failure');
        state = rootReducer(state, triggerCoolingFailureFailed('Alert error'));
        expect(state.incidents.triggerCoolingFailure.isError).toBe(true);
        state = rootReducer(state, resetTriggerCoolingFailure());
        expect(selectCoolingFailureSummary(state)).toBeNull();

        state = rootReducer(
            state,
            approveRescuePlan({
                incidentId: mockOpenIncident.id,
                rescuePlanId: 'plan-1',
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Alpha',
            }),
        );
        expect(selectApprovingPlanId(state)).toBe('plan-1');
        state = rootReducer(state, approveRescuePlanSuccess());
        expect(selectApprovingPlanId(state)).toBeNull();
        state = rootReducer(state, approveRescuePlanFailed('Conflict'));
        expect(state.incidents.approveRescuePlan.isError).toBe(true);
        state = rootReducer(state, resetApproveRescuePlan());
        expect(state.incidents.approveRescuePlan.isError).toBe(false);
    });

    it('manages audit, simulator, and snackbar slices completely', () => {
        let state = rootReducer(undefined, { type: '@@INIT' });

        // Audit
        state = rootReducer(state, getAuditLogList(undefined));
        state = rootReducer(state, getAuditLogListSuccess(mockAuditLogs));
        expect(selectAuditLogList(state)).toHaveLength(mockAuditLogs.length);
        state = rootReducer(state, setAuditEventFilter('SPLIT_ROLLBACK'));
        expect(selectAuditEventFilter(state)).toBe('SPLIT_ROLLBACK');
        state = rootReducer(state, getAuditLogListFailed('Audit fail'));
        expect(state.audit.auditLogList.isError).toBe(true);
        state = rootReducer(state, resetGetAuditLogList());
        expect(selectAuditEventFilter(state)).toBe('ALL');

        // Simulator
        state = rootReducer(state, runFlashSurge({ trucks: mockTrucks }));
        expect(selectFlashSurgeLoading(state)).toBe(true);
        state = rootReducer(
            state,
            runFlashSurgeSuccess({
                totalFired: 50,
                confirmed: 4,
                atomicRollbacks: 46,
                oversold: 0,
                deadlocks: 0,
            }),
        );
        expect(selectFlashSurgeResult(state)?.oversold).toBe(0);

        state = rootReducer(state, runRetryStorm({ trucks: mockTrucks }));
        expect(selectRetryStormLoading(state)).toBe(true);
        state = rootReducer(
            state,
            runRetryStormSuccess({
                totalFired: 20,
                executedOnce: 1,
                idempotentReplays: 19,
                doubleBooked: 0,
                idempotencyKey: 'retry-1',
            }),
        );
        expect(selectRetryStormResult(state)?.idempotentReplays).toBe(19);

        state = rootReducer(state, runOverrideRace({ incident: mockOpenIncident }));
        expect(selectOverrideRaceLoading(state)).toBe(true);
        state = rootReducer(
            state,
            runOverrideRaceSuccess({
                winnerDispatcher: 'Dispatcher Alpha',
                winnerStatus: 200,
                versionTransition: 'Rev 1 → 2',
                loserDispatcher: 'Dispatcher Beta',
                loserStatus: 409,
                reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
            }),
        );
        expect(selectOverrideRaceResult(state)?.winnerDispatcher).toBe(
            'Dispatcher Alpha',
        );

        // Reset seed clears all simulator result summaries
        state = rootReducer(state, resetSeedData());
        expect(selectResetSeedLoading(state)).toBe(true);
        state = rootReducer(state, resetSeedDataSuccess());
        expect(selectFlashSurgeResult(state)).toBeNull();
        expect(selectRetryStormResult(state)).toBeNull();
        expect(selectOverrideRaceResult(state)).toBeNull();

        state = rootReducer(state, resetSeedDataFailed('Reset err'));
        state = rootReducer(state, runFlashSurgeFailed('Surge err'));
        state = rootReducer(state, runRetryStormFailed('Retry err'));
        state = rootReducer(state, runOverrideRaceFailed('Race err'));
        state = rootReducer(state, resetResetSeedData());
        state = rootReducer(state, resetRunFlashSurge());
        state = rootReducer(state, resetRunRetryStorm());
        state = rootReducer(state, resetRunOverrideRace());
        expect(state.simulator.overrideRace.isError).toBe(false);

        // Snackbar (caps stack at 4 items)
        state = rootReducer(state, showSuccessSnackbar('Saved'));
        state = rootReducer(state, showInfoSnackbar({ title: 'Info', message: 'Note' }));
        state = rootReducer(state, showWarningSnackbar('Warn'));
        state = rootReducer(state, showErrorSnackbar('Err 1'));
        state = rootReducer(state, showErrorSnackbar('Err 2'));
        expect(selectSnackbarItems(state)).toHaveLength(4);

        const firstId = selectSnackbarItems(state)[0].id;
        state = rootReducer(state, dismissSnackbar(firstId));
        expect(selectSnackbarItems(state)).toHaveLength(3);

        state = rootReducer(state, resetSnackbar());
        expect(selectSnackbarItems(state)).toEqual([]);
    });
});
