import { RootState } from '../../store';

export const selectAuditState = (state: RootState) => state.audit;
export const selectAuditLogListState = (state: RootState) =>
    state.audit.auditLogList;
export const selectAuditLogList = (state: RootState) =>
    state.audit.auditLogList.data;
export const selectAuditEventFilter = (state: RootState) =>
    state.audit.auditLogList.eventFilter;
