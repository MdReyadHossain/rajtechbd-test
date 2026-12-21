import { BadRequestException, ConflictException } from '@nestjs/common';
import { IdempotencyStatus } from '../../../db/enums/cold-chain.enums';
import { AuditService } from '../../audit/audit.service';
import { IdempotencyRepository } from './idempotency.repository';
import { IdempotencyService } from './idempotency.service';

describe('IdempotencyService', () => {
    let service: IdempotencyService;
    let mockRepo: jest.Mocked<IdempotencyRepository>;
    let mockAudit: jest.Mocked<AuditService>;

    beforeEach(() => {
        mockRepo = {
            tryClaim: jest.fn(),
            findByKey: jest.fn(),
            markCompleted: jest.fn().mockResolvedValue(undefined),
            releaseInProgressClaim: jest.fn().mockResolvedValue(undefined),
        } as unknown as jest.Mocked<IdempotencyRepository>;

        mockAudit = {
            logInTransaction: jest.fn(),
            logIndependent: jest.fn().mockResolvedValue(undefined),
            findLatest: jest.fn(),
        } as unknown as jest.Mocked<AuditService>;

        service = new IdempotencyService(mockRepo, mockAudit);
    });

    it('throws BadRequestException when Idempotency-Key is missing or blank', async () => {
        await expect(
            service.execute({
                key: '   ',
                endpoint: 'POST /api/bookings',
                handler: async () => ({ statusCode: 201, body: { ok: true } }),
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('executes handler once on initial claim and stores COMPLETED response', async () => {
        mockRepo.tryClaim.mockResolvedValue(true);
        const handler = jest.fn().mockResolvedValue({
            statusCode: 201,
            body: { status: true, id: 'shp-1' },
        });

        const res = await service.execute({
            key: 'key-1',
            endpoint: 'POST /api/bookings',
            handler,
        });

        expect(handler).toHaveBeenCalledTimes(1);
        expect(mockRepo.markCompleted).toHaveBeenCalledWith('key-1', 201, {
            status: true,
            id: 'shp-1',
        });
        expect(res).toEqual({
            statusCode: 201,
            body: { status: true, id: 'shp-1' },
            replayed: false,
        });
    });

    it('replays cached COMPLETED response without executing handler and logs IDEMPOTENT_REPLAY', async () => {
        mockRepo.tryClaim.mockResolvedValue(false);
        mockRepo.findByKey.mockResolvedValue({
            key: 'key-1',
            endpoint: 'POST /api/bookings',
            status: IdempotencyStatus.COMPLETED,
            responseStatus: 201,
            responseBody: { status: true, id: 'shp-1' },
            createdAt: new Date(),
            updatedAt: new Date(),
        });
        const handler = jest.fn();

        const res = await service.execute({
            key: 'key-1',
            endpoint: 'POST /api/bookings',
            actor: 'ERP-01',
            handler,
        });

        expect(handler).not.toHaveBeenCalled();
        expect(res).toEqual({
            statusCode: 201,
            body: { status: true, id: 'shp-1' },
            replayed: true,
        });
        expect(mockAudit.logIndependent).toHaveBeenCalledWith(
            expect.objectContaining({
                eventType: 'IDEMPOTENT_REPLAY',
                entityId: 'key-1',
            }),
        );
    });

    it('throws 409 Conflict if duplicate key stays IN_PROGRESS beyond wait window', async () => {
        mockRepo.tryClaim.mockResolvedValue(false);
        mockRepo.findByKey.mockResolvedValue({
            key: 'key-inflight',
            endpoint: 'POST /api/bookings',
            status: IdempotencyStatus.IN_PROGRESS,
            responseStatus: null,
            responseBody: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        await expect(
            service.execute({
                key: 'key-inflight',
                endpoint: 'POST /api/bookings',
                waitForInFlightMs: 0,
                handler: jest.fn(),
            }),
        ).rejects.toThrow(ConflictException);
    });

    it('releases IN_PROGRESS claim if handler throws unexpected runtime error', async () => {
        mockRepo.tryClaim.mockResolvedValue(true);

        await expect(
            service.execute({
                key: 'key-err',
                endpoint: 'POST /api/bookings',
                handler: async () => {
                    throw new Error('Unexpected crash');
                },
            }),
        ).rejects.toThrow('Unexpected crash');

        expect(mockRepo.releaseInProgressClaim).toHaveBeenCalledWith('key-err');
    });
});
