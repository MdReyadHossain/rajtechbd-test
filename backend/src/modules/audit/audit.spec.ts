import { EntityManager } from 'typeorm';
import { AuditLog } from '../../db/entities/audit-log.entity';
import { EventsService } from '../events/events.service';
import { AuditController } from './audit.controller';
import { AuditRepository } from './audit.repository';
import { AuditService } from './audit.service';

describe('AuditService & AuditController', () => {
    const sampleLog: AuditLog = {
        id: 'aud-1',
        eventType: 'BOOKING_CONFIRMED',
        actor: 'Operations Dispatcher',
        entityType: 'SHIPMENT',
        entityId: 'shp-1',
        version: 1,
        details: { totalPallets: 4 },
        createdAt: new Date('2026-12-22T12:00:00Z'),
    };

    it('delegates logInTransaction, emits SSE on logIndependent, and queries latest logs via controller', async () => {
        const mockRepo = {
            insertWithManager: jest.fn().mockResolvedValue(sampleLog),
            insertIndependent: jest.fn().mockResolvedValue({
                ...sampleLog,
                id: 'aud-2',
                eventType: 'SPLIT_ROLLBACK',
            }),
            findLatest: jest.fn().mockResolvedValue([sampleLog]),
        } as unknown as AuditRepository;

        const mockEvents = {
            emit: jest.fn(),
        } as unknown as EventsService;

        const service = new AuditService(mockRepo, mockEvents);
        const controller = new AuditController(service);

        const manager = {} as EntityManager;
        const txLog = await service.logInTransaction(manager, {
            eventType: 'BOOKING_CONFIRMED',
            actor: 'Operations Dispatcher',
            entityType: 'SHIPMENT',
            entityId: 'shp-1',
            version: 1,
            details: { totalPallets: 4 },
        });
        expect(txLog.id).toBe('aud-1');
        expect(mockRepo.insertWithManager).toHaveBeenCalledWith(
            manager,
            expect.objectContaining({ eventType: 'BOOKING_CONFIRMED' }),
        );

        const indLog = await service.logIndependent({
            eventType: 'SPLIT_ROLLBACK',
            actor: 'Operations Dispatcher',
            entityType: 'SHIPMENT',
            entityId: 'SHP-FAIL',
            details: { rolledBack: true },
        });
        expect(indLog.eventType).toBe('SPLIT_ROLLBACK');
        expect(mockEvents.emit).toHaveBeenCalledWith(
            'AUDIT_LOG_CREATED',
            expect.objectContaining({ id: 'aud-2', eventType: 'SPLIT_ROLLBACK' }),
        );

        const list = await controller.getAuditLogs({
            eventType: 'BOOKING_CONFIRMED',
            limit: 25,
        });
        expect(list).toHaveLength(1);
        expect(mockRepo.findLatest).toHaveBeenCalledWith({
            eventType: 'BOOKING_CONFIRMED',
            limit: 25,
        });
    });
});
