import { combineReducers } from '@reduxjs/toolkit';
import auditReducer from './features/audit/audit.slice';
import bookingsReducer from './features/bookings/bookings.slice';
import fleetReducer from './features/fleet/fleet.slice';
import incidentsReducer from './features/incidents/incidents.slice';
import simulatorReducer from './features/simulator/simulator.slice';
import snackbarReducer from './features/snackbar/snackbar.slice';

const rootReducer = combineReducers({
    snackbar: snackbarReducer,
    fleet: fleetReducer,
    bookings: bookingsReducer,
    incidents: incidentsReducer,
    audit: auditReducer,
    simulator: simulatorReducer,
});

export default rootReducer;
