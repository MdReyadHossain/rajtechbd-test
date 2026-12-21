import { DataSource, EntityManager } from 'typeorm';
import { buildDataSourceOptions, COLDCHAIN_ENTITIES } from './data-source';
import { SeedService } from './seed.service';
import { Hub } from './entities/hub.entity';
import { Truck } from './entities/truck.entity';
import { Shipment } from './entities/shipment.entity';
import { ShipmentAllocation } from './entities/shipment-allocation.entity';
import { AuditLog } from './entities/audit-log.entity';
import { TempZone } from './enums/cold-chain.enums';

describe('Database configuration & SeedService', () => {
    it('configures TypeORM with synchronize: false and registers all 8 entities', () => {
        const options = buildDataSourceOptions();
        expect(options.synchronize).toBe(false);
        expect(COLDCHAIN_ENTITIES).toHaveLength(8);
    });

    it('seedIfEmpty skips seeding when hubs and trucks already exist (idempotent)', async () => {
        const mockManager = {
            count: jest.fn((entity: unknown) => {
                if (entity === Hub) return Promise.resolve(4);
                if (entity === Truck) return Promise.resolve(8);
                if (entity === Shipment) return Promise.resolve(3);
                if (entity === ShipmentAllocation) return Promise.resolve(3);
                if (entity === AuditLog) return Promise.resolve(1);
                return Promise.resolve(0);
            }),
            getRepository: jest.fn(),
        } as unknown as EntityManager;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) => cb(mockManager)),
        } as unknown as DataSource;

        const service = new SeedService(mockDataSource);
        const result = await service.seedIfEmpty();

        expect(result).toEqual({
            seeded: false,
            hubs: 4,
            trucks: 8,
            shipments: 3,
            allocations: 3,
            auditLogs: 1,
        });
        expect(mockManager.getRepository).not.toHaveBeenCalled();
    });

    it('seedIfEmpty populates 4 hubs, 8 trucks (4 frozen + 4 chilled), 3 shipments, and 3 allocations when empty', async () => {
        const savedTrucks: Truck[] = [];
        let uuidCounter = 1;
        const nextId = () => `00000000-0000-4000-8000-${String(uuidCounter++).padStart(12, '0')}`;

        const createMockRepo = (entity: unknown) => ({
            create: jest.fn((data: Record<string, unknown>) => ({ ...data })),
            save: jest.fn((input: unknown) => {
                if (Array.isArray(input)) {
                    const saved = input.map((item) => ({ id: nextId(), ...item }));
                    if (entity === Truck) {
                        savedTrucks.push(...(saved as Truck[]));
                    }
                    return Promise.resolve(saved);
                }
                return Promise.resolve({ id: nextId(), ...(input as Record<string, unknown>) });
            }),
        });

        const repos = new Map<unknown, ReturnType<typeof createMockRepo>>([
            [Hub, createMockRepo(Hub)],
            [Truck, createMockRepo(Truck)],
            [Shipment, createMockRepo(Shipment)],
            [ShipmentAllocation, createMockRepo(ShipmentAllocation)],
            [AuditLog, createMockRepo(AuditLog)],
        ]);

        const mockManager = {
            count: jest.fn().mockResolvedValue(0),
            getRepository: jest.fn((entity: unknown) => repos.get(entity)),
            query: jest.fn().mockResolvedValue(undefined),
        } as unknown as EntityManager;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) => cb(mockManager)),
        } as unknown as DataSource;

        const service = new SeedService(mockDataSource);
        const result = await service.seedIfEmpty();

        expect(result).toEqual({
            seeded: true,
            hubs: 4,
            trucks: 8,
            shipments: 3,
            allocations: 3,
            auditLogs: 1,
        });

        const frozenTrucks = savedTrucks.filter((t) => t.tempZone === TempZone.FROZEN_MINUS_20);
        const chilledTrucks = savedTrucks.filter((t) => t.tempZone === TempZone.CHILLED_2_TO_8);
        expect(frozenTrucks).toHaveLength(4);
        expect(chilledTrucks).toHaveLength(4);

        for (const truck of savedTrucks) {
            expect(truck.totalCapacity).toBeGreaterThanOrEqual(10);
            expect(truck.totalCapacity).toBeLessThanOrEqual(16);
            expect(truck.availablePallets).toBeGreaterThanOrEqual(0);
            expect(truck.availablePallets).toBeLessThanOrEqual(truck.totalCapacity);
        }

        const trkFrz01 = savedTrucks.find((t) => t.code === 'TRK-FRZ-01');
        expect(trkFrz01?.availablePallets).toBe(8); // 14 - 6 pre-booked mRNA Vaccines
    });

    it('resetAndSeed truncates all tables and re-seeds cleanly', async () => {
        let uuidCounter = 1;
        const nextId = () => `00000000-0000-4000-8000-${String(uuidCounter++).padStart(12, '0')}`;
        const createMockRepo = () => ({
            create: jest.fn((data: Record<string, unknown>) => ({ ...data })),
            save: jest.fn((input: unknown) =>
                Array.isArray(input)
                    ? Promise.resolve(input.map((item) => ({ id: nextId(), ...item })))
                    : Promise.resolve({ id: nextId(), ...(input as Record<string, unknown>) }),
            ),
        });

        const mockManager = {
            query: jest.fn().mockResolvedValue(undefined),
            getRepository: jest.fn(() => createMockRepo()),
        } as unknown as EntityManager;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) => cb(mockManager)),
        } as unknown as DataSource;

        const service = new SeedService(mockDataSource);
        const result = await service.resetAndSeed();

        expect(mockManager.query).toHaveBeenCalledWith(expect.stringContaining('TRUNCATE TABLE'));
        expect(result.seeded).toBe(true);
        expect(result.hubs).toBe(4);
        expect(result.trucks).toBe(8);
        expect(result.shipments).toBe(3);
    });
});
