import { Hub, Truck } from '../../../types/coldchain.types';

export interface IFleetState {
    truckList: {
        data: Truck[];
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
    hubList: {
        data: Hub[];
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
}
