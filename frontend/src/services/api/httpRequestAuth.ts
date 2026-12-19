import axios from 'axios';
import ResponseInterface from '../../interface/response.interface.ts';
import CookieService from '../cookie.service.ts';
import { errorResponseBody, responseBody } from './httpRequest.ts';

const accessToken = import.meta.env.VITE_USER_ACCESS_TOKEN;
if (!accessToken) throw Error('User access token not found in import.meta env!');

const axiosInstanceEm = axios.create({
    baseURL: import.meta.env.VITE_BACKEND_API_URL,
    timeout: 10000,
});

axiosInstanceEm.interceptors.request.use(
    function (config) {
        // Do something before request is sent
        const token = CookieService.getCookie(accessToken);
        config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    function (error) {
        // Do something with request error
        return Promise.reject(error);
    }
);

const httpRequestAuth = {
    get: <T>(url = '', params = {}): Promise<ResponseInterface<T>> =>
        axiosInstanceEm.get<ResponseInterface<T>>(url, { params: params }).then(responseBody).catch(errorResponseBody),

    post: <T>(url = '', body = {}, config = {}): Promise<ResponseInterface<T>> =>
        axiosInstanceEm.post<ResponseInterface<T>>(url, body, config).then(responseBody).catch(errorResponseBody),

    put: <T>(url = '', body = {}) => axiosInstanceEm.put<ResponseInterface<T>>(url, body).then(responseBody).catch(errorResponseBody),

    patch: <T>(url = '', body = {}) => axiosInstanceEm.patch<ResponseInterface<T>>(url, body).then(responseBody).catch(errorResponseBody),

    delete: <T>(url = '', params = {}, body = {}) =>
        axiosInstanceEm
            .delete<ResponseInterface<T>>(url, {
                data: body,
                params: params,
            })
            .then(responseBody)
            .catch(errorResponseBody),
};

export default httpRequestAuth;
