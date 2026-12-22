import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AuditLog } from '../../../types/coldchain.types';
import { IAuditListPayload, IAuditState } from './audit.interface';

const initialState: IAuditState = {
    auditLogList: {
        data: [],
        eventFilter: 'ALL',
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
};

const auditSlice = createSlice({
    name: 'audit',
    initialState,
    reducers: {
        // Audit Log List API (base, success, failed, reset)
        getAuditLogList: (
            state,
            _action: PayloadAction<IAuditListPayload | undefined>,
        ) => {
            state.auditLogList.isLoading = true;
            state.auditLogList.isError = false;
            state.auditLogList.errorMessage = '';
        },
        getAuditLogListSuccess: (state, action: PayloadAction<AuditLog[]>) => {
            state.auditLogList.data = action.payload;
            state.auditLogList.isLoading = false;
            state.auditLogList.isSuccess = true;
            state.auditLogList.isError = false;
        },
        getAuditLogListFailed: (state, action: PayloadAction<string | undefined>) => {
            state.auditLogList.isLoading = false;
            state.auditLogList.isSuccess = false;
            state.auditLogList.isError = true;
            state.auditLogList.errorMessage =
                action.payload || 'Failed to fetch audit logs';
        },
        resetGetAuditLogList: (state) => {
            state.auditLogList = { ...initialState.auditLogList };
        },
        setAuditEventFilter: (state, action: PayloadAction<string>) => {
            state.auditLogList.eventFilter = action.payload;
        },
    },
});

export const {
    getAuditLogList,
    getAuditLogListSuccess,
    getAuditLogListFailed,
    resetGetAuditLogList,
    setAuditEventFilter,
} = auditSlice.actions;

export default auditSlice.reducer;
