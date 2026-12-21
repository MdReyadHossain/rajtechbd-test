import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_BACKEND_API_URL || '/api';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

export interface HealthResponse {
    status: string;
    service: string;
    database: string;
    timestamp: string;
}

export async function fetchHealth(): Promise<HealthResponse> {
    const response = await apiClient.get<HealthResponse>('/health');
    return response.data;
}
