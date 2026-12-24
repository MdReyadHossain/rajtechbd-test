import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/HttpExceptionFilter';
import { TempZone } from '../src/db/enums/cold-chain.enums';

interface TruckDto {
    id: string;
    code: string;
    tempZone: TempZone;
    totalCapacity: number;
    availablePallets: number;
    bookedPallets: number;
    status: string;
}

describe('Milestone 3 Concurrency, Rollback & Idempotency (PostgreSQL Integration)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    beforeAll(async () => {
        process.env.DB_HOST = process.env.DB_HOST || '127.0.0.1';
        process.env.DB_PORT = process.env.DB_PORT || '5433';
        process.env.DB_USER = process.env.DB_USER || 'coldchain';
        process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'coldchain_pass';
        process.env.DB_DATABASE = process.env.DB_DATABASE || 'coldchain_db';
        process.env.DB_SSL = 'false';

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalFilters(new HttpExceptionFilter());
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
        await app.init();

        dataSource = app.get(DataSource);
    }, 30000);

    afterAll(async () => {
        if (app) {
            await app.close();
        }
    });

    beforeEach(async () => {
        const resetRes = await request(app.getHttpServer()).post('/api/admin/reset');
        expect(resetRes.status).toBe(200);
    });

    it('GET /api/hubs and GET /api/trucks return seeded cold-chain fleet', async () => {
        const [hubsRes, trucksRes] = await Promise.all([
            request(app.getHttpServer()).get('/api/hubs'),
            request(app.getHttpServer()).get('/api/trucks'),
        ]);

        expect(hubsRes.status).toBe(200);
        expect(hubsRes.body).toHaveLength(4);
        expect(trucksRes.status).toBe(200);
        expect(trucksRes.body).toHaveLength(8);
        const frz01 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-01');
        expect(frz01).toBeDefined();
        expect(frz01!.totalCapacity).toBe(14);
        expect(frz01!.availablePallets).toBe(8);
        expect(frz01!.bookedPallets).toBe(6);
    });

    it('(a) 60 concurrent bookings against 8 available pallets never oversell', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz01 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-01')!;
        expect(trkFrz01.availablePallets).toBe(8);

        const totalRequests = 60;
        const responses = await Promise.all(
            Array.from({ length: totalRequests }, (_, idx) =>
                request(app.getHttpServer())
                    .post('/api/bookings')
                    .set('Idempotency-Key', `flash-surge-single-${idx}`)
                    .send({
                        cargoType: 'mRNA Vaccine Surge Batch',
                        tempZone: TempZone.FROZEN_MINUS_20,
                        actor: `ERP-SURGE-${idx}`,
                        legs: [{ truckId: trkFrz01.id, pallets: 1 }],
                    }),
            ),
        );

        const confirmed = responses.filter((r) => r.status === 201);
        const conflicts = responses.filter((r) => r.status === 409);
        const serverErrors = responses.filter((r) => r.status >= 500);

        expect(serverErrors).toHaveLength(0);
        expect(confirmed).toHaveLength(8);
        expect(conflicts).toHaveLength(totalRequests - 8);

        const afterRes = await request(app.getHttpServer()).get('/api/trucks');
        const afterTruck = (afterRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-01')!;
        expect(afterTruck.availablePallets).toBe(0);
        expect(afterTruck.bookedPallets).toBe(afterTruck.totalCapacity);

        const [{ sum }] = (await dataSource.query(
            `SELECT COALESCE(SUM(pallets), 0)::int AS sum FROM shipment_allocations WHERE truck_id = $1 AND is_active = true`,
            [trkFrz01.id],
        )) as Array<{ sum: number }>;
        expect(sum).toBe(14);
    }, 30000);

    it('(b) failing split-bookings roll back 100% cleanly and concurrent bidirectional split-bookings have zero deadlocks', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trucks = trucksRes.body as TruckDto[];
        const trkA = trucks.find((t) => t.code === 'TRK-FRZ-01')!; // 8 avail
        const trkB = trucks.find((t) => t.code === 'TRK-FRZ-02')!; // 12 avail
        const trkChilled = trucks.find((t) => t.code === 'TRK-CHL-01')!; // CHILLED

        // 1. Failing split-booking (leg 1 fits, leg 2 exceeds capacity) must roll back leg 1 cleanly
        const failSplitCap = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'split-rollback-cap-1')
            .send({
                cargoType: 'Frozen Export Lot',
                tempZone: TempZone.FROZEN_MINUS_20,
                actor: 'ERP-SPLIT-TEST',
                legs: [
                    { truckId: trkA.id, pallets: 4 },
                    { truckId: trkB.id, pallets: 15 },
                ],
            });
        expect(failSplitCap.status).toBe(409);
        expect(failSplitCap.body.rolledBack).toBe(true);

        // 2. Failing split-booking (leg 1 matches temp zone, leg 2 mismatches) must roll back cleanly
        const failSplitTemp = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'split-rollback-temp-1')
            .send({
                cargoType: 'Frozen Export Lot',
                tempZone: TempZone.FROZEN_MINUS_20,
                actor: 'ERP-SPLIT-TEST',
                legs: [
                    { truckId: trkA.id, pallets: 2 },
                    { truckId: trkChilled.id, pallets: 2 },
                ],
            });
        expect(failSplitTemp.status).toBe(422);
        expect(failSplitTemp.body.rolledBack).toBe(true);

        // Confirm zero pallets were deducted from ANY truck
        const midTrucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const midTrucks = midTrucksRes.body as TruckDto[];
        expect(midTrucks.find((t) => t.id === trkA.id)!.availablePallets).toBe(8);
        expect(midTrucks.find((t) => t.id === trkB.id)!.availablePallets).toBe(12);
        expect(midTrucks.find((t) => t.id === trkChilled.id)!.availablePallets).toBe(9);

        // Confirm SPLIT_ROLLBACK entries survived transaction rollback in audit_logs
        const rollbackAudits = await request(app.getHttpServer()).get(
            '/api/audit-logs?eventType=SPLIT_ROLLBACK',
        );
        expect(rollbackAudits.status).toBe(200);
        expect(rollbackAudits.body.length).toBeGreaterThanOrEqual(2);

        // 3. Bidirectional deadlock stress test: 40 concurrent split bookings requesting (A,B) vs (B,A)
        const concurrentSplits = await Promise.all(
            Array.from({ length: 40 }, (_, idx) => {
                const legs =
                    idx % 2 === 0
                        ? [
                              { truckId: trkA.id, pallets: 2 },
                              { truckId: trkB.id, pallets: 3 },
                          ]
                        : [
                              { truckId: trkB.id, pallets: 3 },
                              { truckId: trkA.id, pallets: 2 },
                          ];

                return request(app.getHttpServer())
                    .post('/api/bookings')
                    .set('Idempotency-Key', `deadlock-stress-${idx}`)
                    .send({
                        cargoType: 'Deadlock Test Cargo',
                        tempZone: TempZone.FROZEN_MINUS_20,
                        actor: `ERP-BIDIR-${idx}`,
                        legs,
                    });
            }),
        );

        const serverErrors = concurrentSplits.filter((r) => r.status >= 500);
        const confirmed = concurrentSplits.filter((r) => r.status === 201);
        const conflicts = concurrentSplits.filter((r) => r.status === 409);

        expect(serverErrors).toHaveLength(0); // Zero PostgreSQL deadlocks (40P01)
        // trkA has 8 avail (2 per booking -> max 4 bookings), trkB has 12 avail (3 per booking -> max 4 bookings)
        expect(confirmed).toHaveLength(4);
        expect(conflicts).toHaveLength(36);

        const finalTrucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const finalTrucks = finalTrucksRes.body as TruckDto[];
        expect(finalTrucks.find((t) => t.id === trkA.id)!.availablePallets).toBe(0);
        expect(finalTrucks.find((t) => t.id === trkB.id)!.availablePallets).toBe(0);
    }, 30000);

    it('(c) 20 simultaneous duplicate requests with same Idempotency-Key execute strictly once', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz02 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-02')!;
        expect(trkFrz02.availablePallets).toBe(12);

        const sharedKey = 'erp-retry-storm-key-001';
        const stormResponses = await Promise.all(
            Array.from({ length: 20 }, () =>
                request(app.getHttpServer())
                    .post('/api/bookings')
                    .set('Idempotency-Key', sharedKey)
                    .send({
                        cargoType: 'Retry Storm Biologics',
                        tempZone: TempZone.FROZEN_MINUS_20,
                        actor: 'ERP-RETRY-STORM',
                        legs: [{ truckId: trkFrz02.id, pallets: 5 }],
                    }),
            ),
        );

        const statusCodes = stormResponses.map((r) => r.status);
        expect(statusCodes.every((code) => code === 201)).toBe(true);

        const executedOnce = stormResponses.filter(
            (r) => r.headers['x-idempotent-replay'] !== 'true',
        );
        const replays = stormResponses.filter(
            (r) => r.headers['x-idempotent-replay'] === 'true',
        );

        expect(executedOnce).toHaveLength(1);
        expect(replays).toHaveLength(19);

        // Every single response must return the exact same shipment ID
        const uniqueShipmentIds = new Set(stormResponses.map((r) => r.body.shipment?.id));
        expect(uniqueShipmentIds.size).toBe(1);

        // Truck capacity must be deducted strictly once (12 - 5 = 7)
        const afterRes = await request(app.getHttpServer()).get('/api/trucks');
        const afterTruck = (afterRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-02')!;
        expect(afterTruck.availablePallets).toBe(7);

        // Verify IDEMPOTENT_REPLAY entries were logged in audit_logs
        const replayAudits = await request(app.getHttpServer()).get(
            '/api/audit-logs?eventType=IDEMPOTENT_REPLAY',
        );
        expect(replayAudits.status).toBe(200);
        expect(replayAudits.body).toHaveLength(19);
    }, 30000);

    it('(d) 100 concurrent bookings and 10-way final-1-pallet race never oversell or throw 500s', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz02 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-02')!;
        expect(trkFrz02.availablePallets).toBe(12);

        // 1. 100 concurrent bookings for 11 of the 12 slots (leaving 1 slot for the last-slot race)
        // First reserve 11 via 100 concurrent 1-pallet requests after pre-booking 0 -> wait: let's drain 11 first, or run 100 against 12 slots, then reset for 10-way final-1-pallet race!
        const surge100 = await Promise.all(
            Array.from({ length: 100 }, (_, idx) =>
                request(app.getHttpServer())
                    .post('/api/bookings')
                    .set('Idempotency-Key', `surge-100-req-${idx}`)
                    .send({
                        cargoType: 'High-Volume Vaccine Surge',
                        tempZone: TempZone.FROZEN_MINUS_20,
                        actor: `ERP-100-${idx}`,
                        legs: [{ truckId: trkFrz02.id, pallets: 1 }],
                    }),
            ),
        );
        expect(surge100.filter((r) => r.status >= 500)).toHaveLength(0);
        expect(surge100.filter((r) => r.status === 201)).toHaveLength(12);
        expect(surge100.filter((r) => r.status === 409)).toHaveLength(88);

        // 2. Final-1-pallet 10-way race on TRK-FRZ-04 (10 capacity -> drain 9 -> race 10 requests for final 1 slot)
        const trkFrz04 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-04')!;
        expect(trkFrz04.availablePallets).toBe(10);

        const drain9 = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'drain-9-of-10')
            .send({
                cargoType: 'Pre-Fill Frozen Lot',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: trkFrz04.id, pallets: 9 }],
            });
        expect(drain9.status).toBe(201);

        const lastSlotRace = await Promise.all(
            Array.from({ length: 10 }, (_, idx) =>
                request(app.getHttpServer())
                    .post('/api/bookings')
                    .set('Idempotency-Key', `last-slot-race-${idx}`)
                    .send({
                        cargoType: 'Final Slot Contender',
                        tempZone: TempZone.FROZEN_MINUS_20,
                        legs: [{ truckId: trkFrz04.id, pallets: 1 }],
                    }),
            ),
        );
        expect(lastSlotRace.filter((r) => r.status === 201)).toHaveLength(1);
        expect(lastSlotRace.filter((r) => r.status === 409)).toHaveLength(9);

        const checkAfter = await request(app.getHttpServer()).get('/api/trucks');
        const updatedFrz04 = (checkAfter.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-04')!;
        expect(updatedFrz04.availablePallets).toBe(0);
    }, 45000);
});
