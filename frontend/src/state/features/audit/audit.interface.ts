import { AuditLog } from '../../../types/coldchain.types';

export interface IAuditListPayload {
    eventType?: string;
    entityType?: string;
    limit?: number;
}

export interface IAuditState {
    auditLogList: {
        data: AuditLog[];
        eventFilter: string;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
}
