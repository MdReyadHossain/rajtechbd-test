import { Hub, Truck } from '../types/coldchain.types';
import httpRequest from './api/httpRequest';

export const FleetService = {
    getTrucks(): Promise<Truck[]> {
        return httpRequest.get<Truck[]>('/trucks');
    },

    getHubs(): Promise<Hub[]> {
        return httpRequest.get<Hub[]>('/hubs');
    },
};

export default FleetService;
