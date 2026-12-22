import { AuditLog } from '../types/coldchain.types';
import httpRequest from './api/httpRequest';

export const AuditService = {
    getAuditLogs(params?: {
        eventType?: string;
        entityType?: string;
        limit?: number;
    }): Promise<AuditLog[]> {
        const query: Record<string, unknown> = {
            limit: params?.limit ?? 200,
        };
        if (params?.eventType && params.eventType !== 'ALL') {
            query.eventType = params.eventType;
        }
        if (params?.entityType) {
            query.entityType = params.entityType;
        }
        return httpRequest.get<AuditLog[]>('/audit-logs', query);
    },
};

export default AuditService;
