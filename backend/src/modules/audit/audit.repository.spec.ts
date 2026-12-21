import { DataSource, QueryRunner } from 'typeorm';
import { AuditRepository } from './audit.repository';

describe('AuditRepository', () => {
    it('insertIndependent commits using its own QueryRunner and releases it', async () => {
        const savedRecord = { id: 'audit-1', eventType: 'SPLIT_ROLLBACK' };
        const mockRepo = {
            create: jest.fn((v) => v),
            save: jest.fn().mockResolvedValue(savedRecord),
        };
        const mockQueryRunner = {
            connect: jest.fn().mockResolvedValue(undefined),
            startTransaction: jest.fn().mockResolvedValue(undefined),
            commitTransaction: jest.fn().mockResolvedValue(undefined),
            rollbackTransaction: jest.fn().mockResolvedValue(undefined),
            release: jest.fn().mockResolvedValue(undefined),
            manager: {
                getRepository: jest.fn().mockReturnValue(mockRepo),
            },
        } as unknown as QueryRunner;

        const mockDataSource = {
            createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        } as unknown as DataSource;

        const repo = new AuditRepository(mockDataSource);
        const result = await repo.insertIndependent({
            eventType: 'SPLIT_ROLLBACK',
            actor: 'ERP-01',
            entityType: 'SHIPMENT',
            entityId: 'SHP-1',
            details: { reason: 'INSUFFICIENT_CAPACITY' },
        });

        expect(result).toEqual(savedRecord);
        expect(mockQueryRunner.connect).toHaveBeenCalledTimes(1);
        expect(mockQueryRunner.startTransaction).toHaveBeenCalledTimes(1);
        expect(mockQueryRunner.commitTransaction).toHaveBeenCalledTimes(1);
        expect(mockQueryRunner.rollbackTransaction).not.toHaveBeenCalled();
        expect(mockQueryRunner.release).toHaveBeenCalledTimes(1);
    });

    it('insertIndependent rolls back and releases QueryRunner if save throws', async () => {
        const mockRepo = {
            create: jest.fn((v) => v),
            save: jest.fn().mockRejectedValue(new Error('DB write error')),
        };
        const mockQueryRunner = {
            connect: jest.fn().mockResolvedValue(undefined),
            startTransaction: jest.fn().mockResolvedValue(undefined),
            commitTransaction: jest.fn().mockResolvedValue(undefined),
            rollbackTransaction: jest.fn().mockResolvedValue(undefined),
            release: jest.fn().mockResolvedValue(undefined),
            manager: {
                getRepository: jest.fn().mockReturnValue(mockRepo),
            },
        } as unknown as QueryRunner;

        const mockDataSource = {
            createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        } as unknown as DataSource;

        const repo = new AuditRepository(mockDataSource);
        await expect(
            repo.insertIndependent({
                eventType: 'SPLIT_ROLLBACK',
                actor: 'ERP-01',
                entityType: 'SHIPMENT',
                entityId: 'SHP-1',
                details: {},
            }),
        ).rejects.toThrow('DB write error');

        expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);
        expect(mockQueryRunner.release).toHaveBeenCalledTimes(1);
    });
});
