import { ToastItem } from '../../../types/coldchain.types';

export interface ISnackbarPayload {
    title: string;
    message: string;
    badge?: string;
}

export interface ISnackbarState {
    items: ToastItem[];
}
