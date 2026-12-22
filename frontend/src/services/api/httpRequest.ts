import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { ApiCallResult } from '../../types/coldchain.types';

export const API_BASE_URL = import.meta.env.VITE_BACKEND_API_URL || '/api';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
    },
});

const responseBody = <T>(response: AxiosResponse<T>): T => response.data;

const httpRequest = {
    get: <T>(url = '', params: Record<string, unknown> = {}): Promise<T> =>
        apiClient.get<T>(url, { params }).then(responseBody),

    post: <T>(
        url = '',
        body: unknown = {},
        config: AxiosRequestConfig = {},
    ): Promise<T> => apiClient.post<T>(url, body, config).then(responseBody),

    put: <T>(
        url = '',
        body: unknown = {},
        config: AxiosRequestConfig = {},
    ): Promise<T> => apiClient.put<T>(url, body, config).then(responseBody),

    patch: <T>(
        url = '',
        body: unknown = {},
        config: AxiosRequestConfig = {},
    ): Promise<T> => apiClient.patch<T>(url, body, config).then(responseBody),

    delete: <T>(
        url = '',
        params: Record<string, unknown> = {},
        body: unknown = {},
    ): Promise<T> =>
        apiClient.delete<T>(url, { data: body, params }).then(responseBody),

    /**
     * Preserves HTTP status (200/201/409/422) and X-Idempotent-Replay header
     * without throwing on expected concurrency/conflict responses.
     */
    postWithMeta: async <T>(
        url = '',
        body: unknown = {},
        headers: Record<string, string> = {},
    ): Promise<ApiCallResult<T>> => {
        const res = await apiClient.post<T>(url, body, {
            headers,
            validateStatus: () => true,
        });
        const replayHeader = String(
            res.headers['x-idempotent-replay'] ?? '',
        ).toLowerCase();

        return {
            status: res.status,
            data: res.data,
            isIdempotentReplay: replayHeader === 'true',
        };
    },
};

export default httpRequest;
