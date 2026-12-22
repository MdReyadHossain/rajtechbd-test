import httpRequest from './api/httpRequest';

export interface ResetSeedResponse {
    status: boolean;
    message: string;
    summary: {
        seeded: boolean;
        hubs: number;
        trucks: number;
        shipments: number;
        allocations: number;
        auditLogs: number;
    };
}

export const SimulatorService = {
    resetSeedData(): Promise<ResetSeedResponse> {
        return httpRequest.post<ResetSeedResponse>('/admin/reset');
    },
};

export default SimulatorService;
