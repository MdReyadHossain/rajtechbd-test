import { RootState } from '../../store';

export const selectIncidentsState = (state: RootState) => state.incidents;
export const selectIncidentListState = (state: RootState) =>
    state.incidents.incidentList;
export const selectIncidentList = (state: RootState) =>
    state.incidents.incidentList.data;
export const selectOpenIncident = (state: RootState) =>
    state.incidents.incidentList.data.find((i) => i.status === 'OPEN') ?? null;
export const selectTriggerCoolingFailureState = (state: RootState) =>
    state.incidents.triggerCoolingFailure;
export const selectCoolingFailureSummary = (state: RootState) =>
    state.incidents.triggerCoolingFailure.summaryText;
export const selectCoolingFailureLoading = (state: RootState) =>
    state.incidents.triggerCoolingFailure.isLoading;
export const selectApprovingPlanId = (state: RootState) =>
    state.incidents.approveRescuePlan.approvingPlanId;
