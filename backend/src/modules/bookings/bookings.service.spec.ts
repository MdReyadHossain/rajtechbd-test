import { HttpStatus } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Truck } from '../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../db/enums/cold-chain.enums';
import { AuditService } from '../audit/audit.service';
import { BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { IdempotencyService } from './idempotency/idempotency.service';

describe('BookingsService', () => {
    const truckAId = '00000000-0000-4000-8000-000000000001';
    const truckBId = '00000000-0000-4000-8000-000000000002';

    const makeTruck = (overrides: Partial<Truck>): Truck =>
        ({
            id: truckAId,
            code: 'TRK-FRZ-01',
            tempZone: TempZone.FROZEN_MINUS_20,
            currentTempC: -20,
            totalCapacity: 14,
            availablePallets: 8,
            status: TruckStatus.ACTIVE,
            originHubId: null,
            destinationHubId: null,
            currentLat: 23.4,
            currentLng: 91.1,
            updatedAt: new Date(),
            ...overrides,
        }) as Truck;

    it('sorts truck IDs deterministically before locking and aggregates duplicate leg truckIds', async () => {
        const lockedIdsCaptured: string[][] = [];
        const truckA = makeTruck({ id: truckAId, code: 'TRK-A', availablePallets: 10 });
        const truckB = makeTruck({ id: truckBId, code: 'TRK-B', availablePallets: 10 });

        const mockBookingsRepo = {
            lockTrucksInDeterministicOrder: jest.fn(async (_m: EntityManager, ids: string[]) => {
                lockedIdsCaptured.push(ids);
                return [truckA, truckB];
            }),
            saveTrucks: jest.fn().mockResolvedValue([truckA, truckB]),
            createShipment: jest.fn().mockResolvedValue({
                id: 'shp-1',
                referenceCode: 'SHP-TEST-1',
                cargoType: 'Vaccines',
                tempZone: TempZone.FROZEN_MINUS_20,
                totalPallets: 7,
                spoilageWindowMinutes: 45,
                status: 'CONFIRMED',
            }),
            createAllocations: jest.fn().mockResolvedValue([
                { id: 'alloc-1', truckId: truckAId, pallets: 5 },
                { id: 'alloc-2', truckId: truckBId, pallets: 2 },
            ]),
        } as unknown as BookingsRepository;

        const mockAudit = {
            logInTransaction: jest.fn().mockResolvedValue(undefined),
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
                    markCompletedInTx: jest.fn().mockResolvedValue(undefined),
                })) as { statusCode: number; body: Record<string, unknown> };
                return { statusCode: res.statusCode, body: res.body, replayed: false };
            }),
        } as unknown as IdempotencyService;

        const service = new BookingsService(
            mockDataSource,
            mockBookingsRepo,
            mockIdempotency,
            mockAudit,
        );

        const result = await service.createBooking('idem-split-1', {
            cargoType: 'Vaccines',
            tempZone: TempZone.FROZEN_MINUS_20,
            spoilageWindowMinutes: 45,
            legs: [
                { truckId: truckBId, pallets: 2 },
                { truckId: truckAId, pallets: 3 },
                { truckId: truckAId, pallets: 2 }, // duplicate leg on truckA -> total 5
            ],
        });

        expect(result.statusCode).toBe(HttpStatus.CREATED);
        expect(lockedIdsCaptured[0]).toEqual([truckAId, truckBId]);
        expect(truckA.availablePallets).toBe(5); // 10 - (3 + 2)
        expect(truckB.availablePallets).toBe(8); // 10 - 2
    });

    it('returns 422 and logs SPLIT_ROLLBACK independently on temperature mismatch', async () => {
        const truckA = makeTruck({ id: truckAId, code: 'TRK-FRZ-01', tempZone: TempZone.FROZEN_MINUS_20 });
        const truckB = makeTruck({ id: truckBId, code: 'TRK-CHL-01', tempZone: TempZone.CHILLED_2_TO_8 });

        const mockBookingsRepo = {
            lockTrucksInDeterministicOrder: jest.fn().mockResolvedValue([truckA, truckB]),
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
            mockBookingsRepo,
            mockIdempotency,
            mockAudit,
        );

        const result = await service.createBooking('idem-mismatch', {
            cargoType: 'mRNA Vaccines',
            tempZone: TempZone.FROZEN_MINUS_20,
            legs: [
                { truckId: truckAId, pallets: 2 },
                { truckId: truckBId, pallets: 2 },
            ],
        });

        expect(result.statusCode).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(result.body.rolledBack).toBe(true);
        expect(result.body.reasonCode).toBe('TEMP_ZONE_MISMATCH');
        expect(mockBookingsRepo.saveTrucks).not.toHaveBeenCalled();
        expect(mockAudit.logIndependent).toHaveBeenCalledWith(
            expect.objectContaining({
                eventType: 'SPLIT_ROLLBACK',
            }),
        );
    });
});
