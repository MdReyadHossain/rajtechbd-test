import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import FleetService from '../../../services/fleet.service';
import { showErrorSnackbar } from '../snackbar/snackbar.slice';
import {
    getHubListFailed,
    getHubListSuccess,
    getTruckListFailed,
    getTruckListSuccess,
} from './fleet.slice';

function* getTruckListSaga() {
    try {
        const trucks = yield* call(FleetService.getTrucks);
        yield* put(getTruckListSuccess(trucks));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Failed to fetch live fleet capacity';
        yield* put(getTruckListFailed(message));
        yield* put(showErrorSnackbar({ title: 'Fleet Sync Error', message }));
    }
}

function* getHubListSaga() {
    try {
        const hubs = yield* call(FleetService.getHubs);
        yield* put(getHubListSuccess(hubs));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to fetch regional hubs';
        yield* put(getHubListFailed(message));
        yield* put(showErrorSnackbar({ title: 'Hub Sync Error', message }));
    }
}

function* fleetWatcher() {
    yield takeLatest('fleet/getTruckList', getTruckListSaga);
    yield takeLatest('fleet/getHubList', getHubListSaga);
}

export default function* fleetSaga() {
    yield* all([fleetWatcher()]);
}
