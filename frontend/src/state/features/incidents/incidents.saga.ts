import { PayloadAction } from '@reduxjs/toolkit';
import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import IncidentsService from '../../../services/incidents.service';
import {
    formatReasonBadge,
    sanitizeMessageText,
} from '../../../utils/uiFormatters';
import { getAuditLogList } from '../audit/audit.slice';
import { getTruckList } from '../fleet/fleet.slice';
import { resetRunOverrideRace } from '../simulator/simulator.slice';
import {
    showErrorSnackbar,
    showSuccessSnackbar,
    showWarningSnackbar,
} from '../snackbar/snackbar.slice';
import {
    IApproveRescuePlanPayload,
    ITriggerCoolingFailurePayload,
} from './incidents.interface';
import {
    approveRescuePlanFailed,
    approveRescuePlanSuccess,
    getIncidentList,
    getIncidentListFailed,
    getIncidentListSuccess,
    triggerCoolingFailureFailed,
    triggerCoolingFailureSuccess,
} from './incidents.slice';

function* getIncidentListSaga() {
    try {
        const incidents = yield* call(IncidentsService.getIncidents);
        yield* put(getIncidentListSuccess(incidents));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Failed to fetch cooling incidents';
        yield* put(getIncidentListFailed(message));
        yield* put(showErrorSnackbar({ title: 'Incidents Sync Error', message }));
    }
}

function* triggerCoolingFailureSaga(
    action: PayloadAction<ITriggerCoolingFailurePayload>,
) {
    try {
        const { idempotencyKey, truckId, truckCode, currentTempC, actor } =
            action.payload;

        const res = yield* call(IncidentsService.sendIotAlert, idempotencyKey, {
            truckId,
            currentTempC,
            alertType: 'COOLING_FAILURE' as const,
            actor: actor || `Telemetry Sensor (${truckCode})`,
        });

        if (res.status === 201 || res.status === 200) {
            const plansCount = res.data.incident?.rescuePlans?.length ?? 0;
            const planLabel = plansCount === 1 ? 'rescue plan' : 'rescue plans';
            const summaryText = `${truckCode} flagged Cooling Failure (${currentTempC}°C) · ${plansCount} ranked AI ${planLabel} ready`;
            yield* put(triggerCoolingFailureSuccess(summaryText));
            yield* put(resetRunOverrideRace());
            yield* put(
                showWarningSnackbar({
                    title: `Cooling Failure: ${truckCode}`,
                    message: `Local AI Planner generated ${plansCount} safety-verified ${planLabel}.`,
                    badge: res.isIdempotentReplay ? 'Safe Replay' : 'Triage Ready',
                }),
            );
        } else {
            const errMsg = sanitizeMessageText(
                res.data?.message || 'Sensor alert could not be processed',
            );
            yield* put(triggerCoolingFailureFailed(errMsg));
            yield* put(showErrorSnackbar({ title: 'Sensor Alert Error', message: errMsg }));
        }

        yield* put(getTruckList());
        yield* put(getIncidentList());
        yield* put(getAuditLogList(undefined));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Failed to trigger cooling failure';
        yield* put(triggerCoolingFailureFailed(message));
        yield* put(showErrorSnackbar({ title: 'Sensor Alert Error', message }));
    }
}

function* approveRescuePlanSaga(action: PayloadAction<IApproveRescuePlanPayload>) {
    try {
        const { incidentId, rescuePlanId, expectedVersion, dispatcherName } =
            action.payload;
        const res = yield* call(IncidentsService.approveIncident, incidentId, {
            rescuePlanId,
            expectedVersion,
            dispatcherName,
        });

        if (res.status === 200) {
            yield* put(approveRescuePlanSuccess());
            yield* put(
                showSuccessSnackbar({
                    title: 'Rescue Plan Dispatched',
                    message: sanitizeMessageText(res.data.message),
                    badge: `Rev ${res.data.previousVersion} → ${res.data.newVersion}`,
                }),
            );
        } else {
            const msg = sanitizeMessageText(
                res.data?.message || 'Approval blocked due to concurrent update',
            );
            yield* put(approveRescuePlanFailed(msg));
            yield* put(
                showErrorSnackbar({
                    title: 'Competing Approval Blocked',
                    message: msg,
                    badge: formatReasonBadge(res.data?.reasonCode ?? 'Concurrent Update'),
                }),
            );
        }

        yield* put(getTruckList());
        yield* put(getIncidentList());
        yield* put(getAuditLogList(undefined));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Failed to approve rescue plan';
        yield* put(approveRescuePlanFailed(message));
        yield* put(showErrorSnackbar({ title: 'Approval Error', message }));
    }
}

function* incidentsWatcher() {
    yield takeLatest('incidents/getIncidentList', getIncidentListSaga);
    yield takeLatest('incidents/triggerCoolingFailure', triggerCoolingFailureSaga);
    yield takeLatest('incidents/approveRescuePlan', approveRescuePlanSaga);
}

export default function* incidentsSaga() {
    yield* all([incidentsWatcher()]);
}
