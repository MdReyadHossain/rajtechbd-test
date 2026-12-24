import { HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { DataSource, EntityManager } from 'typeorm';
import { Truck } from '../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../db/enums/cold-chain.enums';
import { AuditService } from '../audit/audit.service';
import { BookingsController } from './bookings.controller';
import { BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { IdempotencyService } from './idempotency/idempotency.service';

describe('BookingsController & BookingsService Additional Edge Cases', () => {
    it('sets X-Idempotent-Replay header when replayed and forwards body fallback key', async () => {
        const mockService = {
            createBooking: jest.fn().mockResolvedValue({
                statusCode: HttpStatus.CREATED,
                replayed: true,
                body: {
                    status: true,
                    code: HttpStatus.CREATED,
                    message: 'Shipment booking confirmed',
                },
            }),
        } as unknown as BookingsService;

        const controller = new BookingsController(mockService);
        const setHeader = jest.fn();
        const status = jest.fn();
        const res = { setHeader, status } as unknown as Response;

        const body = await controller.createBooking(
            undefined,
            {
                idempotencyKey: '  body-fallback-key-1  ',
                cargoType: 'Seafood',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: '00000000-0000-4000-8000-000000000001', pallets: 2 }],
            },
            res,
        );

        expect(mockService.createBooking).toHaveBeenCalledWith(
            'body-fallback-key-1',
            expect.objectContaining({ cargoType: 'Seafood' }),
        );
        expect(setHeader).toHaveBeenCalledWith('X-Idempotent-Replay', 'true');
        expect(status).toHaveBeenCalledWith(HttpStatus.CREATED);
        expect(body.status).toBe(true);
    });

    it('rejects inactive trucks (409) and nonexistent trucks (422) with human-readable messages and independent audit logs', async () => {
        const truckCoolingId = '00000000-0000-4000-8000-000000000010';
        const missingTruckId = '00000000-0000-4000-8000-000000000099';

        const coolingTruck = {
            id: truckCoolingId,
            code: 'TRK-FRZ-01',
            tempZone: TempZone.FROZEN_MINUS_20,
            totalCapacity: 14,
            availablePallets: 8,
            status: TruckStatus.COOLING_FAILURE,
        } as Truck;

        const mockRepo = {
            lockTrucksInDeterministicOrder: jest
                .fn()
                .mockResolvedValueOnce([coolingTruck])
                .mockResolvedValueOnce([]),
            saveTrucks: jest.fn(),
        } as unknown as BookingsRepository;

        const mockAudit = {
            logInTransaction: jest.fn(),
            logIndependent: jest.fn().mockResolvedValue(undefined),
        } as unknown as AuditService;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) =>
                cb({} as EntityManager),
            ),
        } as unknown as DataSource;

        const mockIdempotency = {
            execute: jest.fn(async (opts: { handler: (h: unknown) => Promise<unknown> }) => {
                const res = (await opts.handler({
                    markCompletedInTx: jest.fn(),
                })) as { statusCode: number; body: Record<string, unknown> };
                return { statusCode: res.statusCode, body: res.body, replayed: false };
            }),
        } as unknown as IdempotencyService;

        const service = new BookingsService(
            mockDataSource,
            mockRepo,
            mockIdempotency,
            mockAudit,
        );

        const inactiveRes = await service.createBooking('key-inactive', {
            cargoType: 'Frozen Plasma',
            tempZone: TempZone.FROZEN_MINUS_20,
            legs: [{ truckId: truckCoolingId, pallets: 2 }],
        });
        expect(inactiveRes.statusCode).toBe(HttpStatus.CONFLICT);
        expect(inactiveRes.body.reasonCode).toBe('TRUCK_NOT_ACTIVE');
        expect(inactiveRes.body.message).toContain('Cooling Failure');
        expect(inactiveRes.body.message).not.toContain('COOLING_FAILURE');

        const missingRes = await service.createBooking('key-missing', {
            cargoType: 'Frozen Plasma',
            tempZone: TempZone.FROZEN_MINUS_20,
            legs: [{ truckId: missingTruckId, pallets: 2 }],
        });
        expect(missingRes.statusCode).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(missingRes.body.reasonCode).toBe('TRUCK_NOT_FOUND');
        expect(mockAudit.logIndependent).toHaveBeenCalledTimes(2);
    });
});
