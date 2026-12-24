import { PayloadAction } from '@reduxjs/toolkit';
import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import AuditService from '../../../services/audit.service';
import BookingsService from '../../../services/bookings.service';
import FleetService from '../../../services/fleet.service';
import IncidentsService from '../../../services/incidents.service';
import SimulatorService from '../../../services/simulator.service';
import {
    getAuditLogList,
    getAuditLogListSuccess,
    setAuditEventFilter,
} from '../audit/audit.slice';
import { getTruckList, getTruckListSuccess } from '../fleet/fleet.slice';
import {
    getIncidentList,
    getIncidentListSuccess,
    resetTriggerCoolingFailure,
} from '../incidents/incidents.slice';
import {
    showErrorSnackbar,
    showInfoSnackbar,
    showSuccessSnackbar,
    showWarningSnackbar,
} from '../snackbar/snackbar.slice';
import {
    IRunFlashSurgePayload,
    IRunOverrideRacePayload,
    IRunRetryStormPayload,
} from './simulator.interface';
import {
    resetSeedDataFailed,
    resetSeedDataSuccess,
    runFlashSurgeFailed,
    runFlashSurgeSuccess,
    runOverrideRaceFailed,
    runOverrideRaceSuccess,
    runRetryStormFailed,
    runRetryStormSuccess,
} from './simulator.slice';

function* resetSeedDataSaga() {
    try {
        yield* call(SimulatorService.resetSeedData);
        const { freshTrucks, freshIncidents, freshAudits } = yield* all({
            freshTrucks: call(FleetService.getTrucks),
            freshIncidents: call(IncidentsService.getIncidents),
            freshAudits: call(AuditService.getAuditLogs, undefined),
        });
        yield* put(getTruckListSuccess(freshTrucks));
        yield* put(getIncidentListSuccess(freshIncidents));
        yield* put(getAuditLogListSuccess(freshAudits));
        yield* put(resetTriggerCoolingFailure());
        yield* put(setAuditEventFilter('ALL'));
        yield* put(resetSeedDataSuccess());
        yield* put(
            showSuccessSnackbar({
                title: 'Seed Data Reset',
                message:
                    'Restored 4 regional hubs, 8 refrigerated trucks, and 3 pre-booked active shipments.',
            }),
        );
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Unable to reset database';
        yield* put(resetSeedDataFailed(message));
        yield* put(showErrorSnackbar({ title: 'Reset Failed', message }));
    }
}

function* runFlashSurgeSaga(action: PayloadAction<IRunFlashSurgePayload>) {
    try {
        const fetchedTrucks = yield* call(FleetService.getTrucks);
        const trucks =
            fetchedTrucks.length > 0 ? fetchedTrucks : action.payload.trucks;
        const activeFrozen = trucks.filter(
            (t) => t.status === 'ACTIVE' && t.tempZone === 'FROZEN_MINUS_20',
        );
        const pool =
            activeFrozen.length >= 2
                ? activeFrozen
                : trucks.filter((t) => t.status === 'ACTIVE');

        if (pool.length < 2) {
            const msg = 'Reset seed data first so at least 2 active trucks are available.';
            yield* put(runFlashSurgeFailed(msg));
            yield* put(showWarningSnackbar({ title: 'Need Active Trucks', message: msg }));
            return;
        }

        const truckA = pool[0];
        const truckB = pool[1];
        const tempZone = truckA.tempZone;
        const runId = Date.now();

        const results = yield* call(() =>
            Promise.all(
                Array.from({ length: 50 }, (_, idx) => {
                    const key = `sim1-surge-${runId}-${idx}`;
                    const legs =
                        idx % 3 === 0
                            ? [{ truckId: truckA.id, pallets: 2 }]
                            : idx % 3 === 1
                              ? [
                                    { truckId: truckA.id, pallets: 2 },
                                    { truckId: truckB.id, pallets: 3 },
                                ]
                              : [
                                    { truckId: truckB.id, pallets: 3 },
                                    { truckId: truckA.id, pallets: 2 },
                                ];

                    return BookingsService.createBooking(key, {
                        cargoType:
                            idx % 3 === 0
                                ? 'Surge Vaccine Crate'
                                : 'Split Cold-Chain Order',
                        tempZone,
                        actor: `Warehouse Order #${String(idx + 1).padStart(2, '0')}`,
                        legs,
                    });
                }),
            ),
        );

        const confirmed = results.filter((r) => r.status === 201).length;
        const atomicRollbacks = results.filter(
            (r) => r.status === 409 || r.status === 422,
        ).length;
        const deadlocks = results.filter((r) => r.status >= 500).length;

        const updatedTrucks = yield* call(FleetService.getTrucks);
        const oversold = updatedTrucks.filter(
            (t) => t.availablePallets < 0 || t.bookedPallets > t.totalCapacity,
        ).length;

        yield* put(
            runFlashSurgeSuccess({
                totalFired: 50,
                confirmed,
                atomicRollbacks,
                oversold,
                deadlocks,
            }),
        );
        yield* put(getTruckList());
        yield* put(getAuditLogList(undefined));

        if (oversold === 0 && deadlocks === 0) {
            yield* put(
                showSuccessSnackbar({
                    title: 'Scenario 1 Complete (50 Concurrent Requests)',
                    message: `Confirmed: ${confirmed} | Atomic Rollbacks: ${atomicRollbacks} | Oversold: ${oversold}`,
                    badge: 'Zero Oversell',
                }),
            );
        } else {
            yield* put(
                showErrorSnackbar({
                    title: 'Scenario 1 Alert',
                    message: `Oversold: ${oversold} | Deadlocks: ${deadlocks}`,
                }),
            );
        }
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Flash-surge simulation failed';
        yield* put(runFlashSurgeFailed(message));
        yield* put(showErrorSnackbar({ title: 'Scenario 1 Error', message }));
    }
}

function* runRetryStormSaga(action: PayloadAction<IRunRetryStormPayload>) {
    try {
        const fetchedTrucks = yield* call(FleetService.getTrucks);
        const trucks =
            fetchedTrucks.length > 0 ? fetchedTrucks : action.payload.trucks;
        const target =
            trucks.find(
                (t) =>
                    t.status === 'ACTIVE' &&
                    t.tempZone === 'FROZEN_MINUS_20' &&
                    t.availablePallets >= 2,
            ) || trucks.find((t) => t.status === 'ACTIVE' && t.availablePallets >= 1);

        if (!target) {
            const msg =
                'Click Reset Seed Data first so an active truck has spare pallet slots.';
            yield* put(runRetryStormFailed(msg));
            yield* put(showWarningSnackbar({ title: 'No Spare Capacity', message: msg }));
            return;
        }

        const palletsToBook = Math.min(2, target.availablePallets);
        const beforeAvailable = target.availablePallets;
        const sharedKey = `sim2-retry-storm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        const results = yield* call(() =>
            Promise.all(
                Array.from({ length: 20 }, () =>
                    BookingsService.createBooking(sharedKey, {
                        cargoType: 'Retry-Storm Biologics Batch',
                        tempZone: target.tempZone,
                        actor: 'Partner Order Gateway',
                        legs: [{ truckId: target.id, pallets: palletsToBook }],
                    }),
                ),
            ),
        );

        const executedOnce = results.filter(
            (r) => r.status === 201 && !r.isIdempotentReplay,
        ).length;
        const idempotentReplays = results.filter((r) => r.isIdempotentReplay).length;

        const afterTrucks = yield* call(FleetService.getTrucks);
        const afterTarget = afterTrucks.find((t) => t.id === target.id);
        const deducted = afterTarget ? beforeAvailable - afterTarget.availablePallets : 0;
        const doubleBooked = Math.max(0, deducted - palletsToBook);

        yield* put(
            runRetryStormSuccess({
                totalFired: 20,
                executedOnce,
                idempotentReplays,
                doubleBooked,
                idempotencyKey: sharedKey,
            }),
        );
        yield* put(getTruckList());
        yield* put(getAuditLogList(undefined));

        yield* put(
            showInfoSnackbar({
                title: 'Scenario 2 Complete (20x Retry Storm)',
                message: `Executed Once: ${executedOnce} | Safe Replays: ${idempotentReplays} | Double-Booked: ${doubleBooked}`,
                badge: 'Safe Replay',
            }),
        );
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Retry storm simulation failed';
        yield* put(runRetryStormFailed(message));
        yield* put(showErrorSnackbar({ title: 'Scenario 2 Error', message }));
    }
}

function* runOverrideRaceSaga(action: PayloadAction<IRunOverrideRacePayload>) {
    try {
        const { incident } = action.payload;
        const proposed = incident.rescuePlans.filter((p) => p.status === 'PROPOSED');

        if (proposed.length < 2) {
            const msg = 'Current incident has fewer than 2 proposed rescue plans.';
            yield* put(runOverrideRaceFailed(msg));
            yield* put(
                showWarningSnackbar({ title: 'Need 2 Competing Plans', message: msg }),
            );
            return;
        }

        const [planAlpha, planBeta] = proposed;
        const [resAlpha, resBeta] = yield* call(() =>
            Promise.all([
                IncidentsService.approveIncident(incident.id, {
                    rescuePlanId: planAlpha.id,
                    expectedVersion: incident.version,
                    dispatcherName: 'Dispatcher Alpha',
                }),
                IncidentsService.approveIncident(incident.id, {
                    rescuePlanId: planBeta.id,
                    expectedVersion: incident.version,
                    dispatcherName: 'Dispatcher Beta',
                }),
            ]),
        );

        const entries = [
            { dispatcher: 'Dispatcher Alpha', res: resAlpha },
            { dispatcher: 'Dispatcher Beta', res: resBeta },
        ];
        const winner = entries.find((e) => e.res.status === 200);
        const loser = entries.find((e) => e.res.status === 409);

        if (winner && loser) {
            const versionTransition = `Rev ${winner.res.data.previousVersion ?? incident.version} → ${winner.res.data.newVersion ?? incident.version + 1}`;
            yield* put(
                runOverrideRaceSuccess({
                    winnerDispatcher: winner.dispatcher,
                    winnerStatus: winner.res.status,
                    versionTransition,
                    loserDispatcher: loser.dispatcher,
                    loserStatus: loser.res.status,
                    reasonCode: loser.res.data.reasonCode ?? 'OPTIMISTIC_LOCK_CONFLICT',
                }),
            );
            yield* put(
                showWarningSnackbar({
                    title: `Competing Approval Resolved (${versionTransition})`,
                    message: `Approved: ${winner.dispatcher}. Blocked duplicate override from ${loser.dispatcher}.`,
                    badge: 'Conflict Blocked',
                }),
            );
        } else {
            yield* put(
                runOverrideRaceFailed('Unexpected override race response statuses'),
            );
        }

        yield* put(getTruckList());
        yield* put(getIncidentList());
        yield* put(getAuditLogList(undefined));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Override race simulation failed';
        yield* put(runOverrideRaceFailed(message));
        yield* put(showErrorSnackbar({ title: 'Scenario 4 Error', message }));
    }
}

function* simulatorWatcher() {
    yield takeLatest('simulator/resetSeedData', resetSeedDataSaga);
    yield takeLatest('simulator/runFlashSurge', runFlashSurgeSaga);
    yield takeLatest('simulator/runRetryStorm', runRetryStormSaga);
    yield takeLatest('simulator/runOverrideRace', runOverrideRaceSaga);
}

export default function* simulatorSaga() {
    yield* all([simulatorWatcher()]);
}
