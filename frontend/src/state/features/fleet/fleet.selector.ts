import { RootState } from '../../store';

export const selectFleetState = (state: RootState) => state.fleet;
export const selectTruckListState = (state: RootState) => state.fleet.truckList;
export const selectTruckList = (state: RootState) => state.fleet.truckList.data;
export const selectTruckListLoading = (state: RootState) => state.fleet.truckList.isLoading;
export const selectHubListState = (state: RootState) => state.fleet.hubList;
export const selectHubList = (state: RootState) => state.fleet.hubList.data;
