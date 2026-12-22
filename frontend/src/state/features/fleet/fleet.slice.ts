import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Hub, Truck } from '../../../types/coldchain.types';
import { IFleetState } from './fleet.interface';

const initialState: IFleetState = {
    truckList: {
        data: [],
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
    hubList: {
        data: [],
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
};

const fleetSlice = createSlice({
    name: 'fleet',
    initialState,
    reducers: {
        // Truck List API (base, success, failed, reset)
        getTruckList: (state) => {
            state.truckList.isLoading = true;
            state.truckList.isError = false;
            state.truckList.errorMessage = '';
        },
        getTruckListSuccess: (state, action: PayloadAction<Truck[]>) => {
            state.truckList.data = action.payload;
            state.truckList.isLoading = false;
            state.truckList.isSuccess = true;
            state.truckList.isError = false;
        },
        getTruckListFailed: (state, action: PayloadAction<string | undefined>) => {
            state.truckList.isLoading = false;
            state.truckList.isSuccess = false;
            state.truckList.isError = true;
            state.truckList.errorMessage = action.payload || 'Failed to fetch trucks';
        },
        resetGetTruckList: (state) => {
            state.truckList = { ...initialState.truckList };
        },

        // Hub List API (base, success, failed, reset)
        getHubList: (state) => {
            state.hubList.isLoading = true;
            state.hubList.isError = false;
            state.hubList.errorMessage = '';
        },
        getHubListSuccess: (state, action: PayloadAction<Hub[]>) => {
            state.hubList.data = action.payload;
            state.hubList.isLoading = false;
            state.hubList.isSuccess = true;
            state.hubList.isError = false;
        },
        getHubListFailed: (state, action: PayloadAction<string | undefined>) => {
            state.hubList.isLoading = false;
            state.hubList.isSuccess = false;
            state.hubList.isError = true;
            state.hubList.errorMessage = action.payload || 'Failed to fetch hubs';
        },
        resetGetHubList: (state) => {
            state.hubList = { ...initialState.hubList };
        },
    },
});

export const {
    getTruckList,
    getTruckListSuccess,
    getTruckListFailed,
    resetGetTruckList,
    getHubList,
    getHubListSuccess,
    getHubListFailed,
    resetGetHubList,
} = fleetSlice.actions;

export default fleetSlice.reducer;
