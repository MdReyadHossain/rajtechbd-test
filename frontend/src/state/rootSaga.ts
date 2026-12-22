import { all } from 'redux-saga/effects';
import auditSaga from './features/audit/audit.saga';
import bookingsSaga from './features/bookings/bookings.saga';
import fleetSaga from './features/fleet/fleet.saga';
import incidentsSaga from './features/incidents/incidents.saga';
import simulatorSaga from './features/simulator/simulator.saga';

export default function* rootSaga() {
    yield all([
        fleetSaga(),
        bookingsSaga(),
        incidentsSaga(),
        auditSaga(),
        simulatorSaga(),
    ]);
}
