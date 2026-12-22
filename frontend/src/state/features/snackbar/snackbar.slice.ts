import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ToastItem } from '../../../types/coldchain.types';
import { ISnackbarPayload, ISnackbarState } from './snackbar.interface';

const initialState: ISnackbarState = {
    items: [],
};

function makeToastId(): string {
    return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizePayload(
    payload: string | ISnackbarPayload,
    defaultTitle: string,
): ISnackbarPayload {
    if (typeof payload === 'string') {
        return { title: defaultTitle, message: payload };
    }
    return payload;
}

const snackbarSlice = createSlice({
    name: 'snackbar',
    initialState,
    reducers: {
        showSuccessSnackbar: (
            state,
            action: PayloadAction<string | ISnackbarPayload>,
        ) => {
            const p = normalizePayload(action.payload, 'Success');
            const item: ToastItem = { id: makeToastId(), variant: 'success', ...p };
            state.items = [item, ...state.items].slice(0, 4);
        },
        showErrorSnackbar: (
            state,
            action: PayloadAction<string | ISnackbarPayload>,
        ) => {
            const p = normalizePayload(action.payload, 'Error');
            const item: ToastItem = { id: makeToastId(), variant: 'error', ...p };
            state.items = [item, ...state.items].slice(0, 4);
        },
        showWarningSnackbar: (
            state,
            action: PayloadAction<string | ISnackbarPayload>,
        ) => {
            const p = normalizePayload(action.payload, 'Warning');
            const item: ToastItem = { id: makeToastId(), variant: 'warning', ...p };
            state.items = [item, ...state.items].slice(0, 4);
        },
        showInfoSnackbar: (
            state,
            action: PayloadAction<string | ISnackbarPayload>,
        ) => {
            const p = normalizePayload(action.payload, 'Info');
            const item: ToastItem = { id: makeToastId(), variant: 'info', ...p };
            state.items = [item, ...state.items].slice(0, 4);
        },
        dismissSnackbar: (state, action: PayloadAction<string>) => {
            state.items = state.items.filter((item) => item.id !== action.payload);
        },
        resetSnackbar: (state) => {
            state.items = [];
        },
    },
});

export const {
    showSuccessSnackbar,
    showErrorSnackbar,
    showWarningSnackbar,
    showInfoSnackbar,
    dismissSnackbar,
    resetSnackbar,
} = snackbarSlice.actions;

export default snackbarSlice.reducer;
