import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CoolingIncident } from '../../../types/coldchain.types';
import {
    IApproveRescuePlanPayload,
    IIncidentsState,
    ITriggerCoolingFailurePayload,
} from './incidents.interface';

const initialState: IIncidentsState = {
    incidentList: {
        data: [],
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    triggerCoolingFailure: {
        summaryText: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    approveRescuePlan: {
        approvingPlanId: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
};

const incidentsSlice = createSlice({
    name: 'incidents',
    initialState,
    reducers: {
        // Incident List API (base, success, failed, reset)
        getIncidentList: (state) => {
            state.incidentList.isLoading = true;
            state.incidentList.isError = false;
            state.incidentList.errorMessage = '';
        },
        getIncidentListSuccess: (state, action: PayloadAction<CoolingIncident[]>) => {
            state.incidentList.data = action.payload;
            state.incidentList.isLoading = false;
            state.incidentList.isSuccess = true;
            state.incidentList.isError = false;
        },
        getIncidentListFailed: (state, action: PayloadAction<string | undefined>) => {
            state.incidentList.isLoading = false;
            state.incidentList.isSuccess = false;
            state.incidentList.isError = true;
            state.incidentList.errorMessage =
                action.payload || 'Failed to fetch cooling incidents';
        },
        resetGetIncidentList: (state) => {
            state.incidentList = { ...initialState.incidentList };
        },

        // Trigger Cooling Failure API (base, success, failed, reset)
        triggerCoolingFailure: (
            state,
            _action: PayloadAction<ITriggerCoolingFailurePayload>,
        ) => {
            state.triggerCoolingFailure.isLoading = true;
            state.triggerCoolingFailure.isError = false;
            state.triggerCoolingFailure.isSuccess = false;
            state.triggerCoolingFailure.errorMessage = '';
        },
        triggerCoolingFailureSuccess: (state, action: PayloadAction<string>) => {
            state.triggerCoolingFailure.summaryText = action.payload;
            state.triggerCoolingFailure.isLoading = false;
            state.triggerCoolingFailure.isSuccess = true;
            state.triggerCoolingFailure.isError = false;
        },
        triggerCoolingFailureFailed: (state, action: PayloadAction<string>) => {
            state.triggerCoolingFailure.isLoading = false;
            state.triggerCoolingFailure.isSuccess = false;
            state.triggerCoolingFailure.isError = true;
            state.triggerCoolingFailure.errorMessage = action.payload;
        },
        resetTriggerCoolingFailure: (state) => {
            state.triggerCoolingFailure = { ...initialState.triggerCoolingFailure };
        },

        // Approve Rescue Plan API (base, success, failed, reset)
        approveRescuePlan: (
            state,
            action: PayloadAction<IApproveRescuePlanPayload>,
        ) => {
            state.approveRescuePlan.approvingPlanId = action.payload.rescuePlanId;
            state.approveRescuePlan.isLoading = true;
            state.approveRescuePlan.isError = false;
            state.approveRescuePlan.isSuccess = false;
            state.approveRescuePlan.errorMessage = '';
        },
        approveRescuePlanSuccess: (state) => {
            state.approveRescuePlan.approvingPlanId = null;
            state.approveRescuePlan.isLoading = false;
            state.approveRescuePlan.isSuccess = true;
            state.approveRescuePlan.isError = false;
        },
        approveRescuePlanFailed: (state, action: PayloadAction<string>) => {
            state.approveRescuePlan.approvingPlanId = null;
            state.approveRescuePlan.isLoading = false;
            state.approveRescuePlan.isSuccess = false;
            state.approveRescuePlan.isError = true;
            state.approveRescuePlan.errorMessage = action.payload;
        },
        resetApproveRescuePlan: (state) => {
            state.approveRescuePlan = { ...initialState.approveRescuePlan };
        },
    },
});

export const {
    getIncidentList,
    getIncidentListSuccess,
    getIncidentListFailed,
    resetGetIncidentList,
    triggerCoolingFailure,
    triggerCoolingFailureSuccess,
    triggerCoolingFailureFailed,
    resetTriggerCoolingFailure,
    approveRescuePlan,
    approveRescuePlanSuccess,
    approveRescuePlanFailed,
    resetApproveRescuePlan,
} = incidentsSlice.actions;

export default incidentsSlice.reducer;
