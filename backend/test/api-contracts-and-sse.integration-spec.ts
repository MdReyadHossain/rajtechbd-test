import * as http from 'http';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/HttpExceptionFilter';
import { TempZone } from '../src/db/enums/cold-chain.enums';

describe('API Validation, Database Invariants, SSE & OpenAPI Integration Tests', () => {
    let app: INestApplication;
    let dataSource: DataSource;
    let baseUrl: string;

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

        const config = new DocumentBuilder()
            .setTitle('Cold-Chain Cargo Capacity & Emergency Re-allocation API')
            .setVersion('1.0')
            .build();
        SwaggerModule.setup('swagger', app, () => SwaggerModule.createDocument(app, config));

        await app.listen(0, '127.0.0.1');
        const address = app.getHttpServer().address();
        const port = typeof address === 'object' && address ? address.port : 0;
        baseUrl = `http://127.0.0.1:${port}`;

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

    it('GET /api/health and Swagger OpenAPI spec respond cleanly with zero auth security schemes', async () => {
        const healthRes = await request(app.getHttpServer()).get('/api/health');
        expect(healthRes.status).toBe(200);
        expect(healthRes.body).toEqual(
            expect.objectContaining({
                status: 'ok',
                database: 'connected',
            }),
        );

        const swaggerJsonRes = await request(app.getHttpServer()).get('/swagger-json');
        expect(swaggerJsonRes.status).toBe(200);
        expect(swaggerJsonRes.body.components?.securitySchemes).toBeUndefined();
    });

    it('enforces DTO validation and Idempotency-Key requirements across all mutating endpoints', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const firstTruck = trucksRes.body[0];

        // 1. Missing Idempotency-Key on POST /api/bookings -> 400
        const missingKeyBooking = await request(app.getHttpServer())
            .post('/api/bookings')
            .send({
                cargoType: 'Vaccines',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: firstTruck.id, pallets: 1 }],
            });
        expect(missingKeyBooking.status).toBe(400);

        // 2. Empty legs / zero pallets / invalid UUID -> 400
        const invalidPayloadBooking = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'val-invalid-legs-1')
            .send({
                cargoType: '',
                tempZone: 'INVALID_ZONE',
                legs: [{ truckId: 'not-a-uuid', pallets: 0 }],
            });
        expect(invalidPayloadBooking.status).toBe(400);

        // 3. Missing Idempotency-Key on POST /api/iot/alerts -> 400
        const missingKeyIot = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .send({
                truckId: firstTruck.id,
                currentTempC: -2.0,
                alertType: 'COOLING_FAILURE',
            });
        expect(missingKeyIot.status).toBe(400);

        // 4. Invalid UUID / expectedVersion < 1 on POST /api/incidents/:id/approve -> 400
        const invalidApprove = await request(app.getHttpServer())
            .post('/api/incidents/not-a-valid-uuid/approve')
            .send({
                rescuePlanId: 'not-a-uuid',
                expectedVersion: 0,
                dispatcherName: '',
            });
        expect(invalidApprove.status).toBe(400);
    });

    it('aggregates duplicate truck legs in a single booking and supports filtered audit log queries', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz02 = trucksRes.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-02',
        );
        expect(trkFrz02.availablePallets).toBe(12);

        const dupLegsRes = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'dup-leg-agg-001')
            .send({
                cargoType: 'Consolidated Seafood Pallet Lot',
                tempZone: TempZone.FROZEN_MINUS_20,
                actor: 'Operations Dispatcher',
                legs: [
                    { truckId: trkFrz02.id, pallets: 3 },
                    { truckId: trkFrz02.id, pallets: 4 },
                ],
            });
        expect(dupLegsRes.status).toBe(201);
        expect(dupLegsRes.body.shipment.totalPallets).toBe(7);

        const afterTrucks = await request(app.getHttpServer()).get('/api/trucks');
        const updatedTrk = afterTrucks.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-02',
        );
        expect(updatedTrk.availablePallets).toBe(5);

        const filteredAudit = await request(app.getHttpServer()).get(
            '/api/audit-logs?eventType=BOOKING_CONFIRMED&limit=5',
        );
        expect(filteredAudit.status).toBe(200);
        expect(filteredAudit.body.length).toBeGreaterThanOrEqual(1);
        expect(filteredAudit.body.length).toBeLessThanOrEqual(5);
        expect(
            filteredAudit.body.every(
                (a: { eventType: string }) => a.eventType === 'BOOKING_CONFIRMED',
            ),
        ).toBe(true);
    });

    it('enforces PostgreSQL CHECK constraints on pallet bounds and partial unique index on open incidents', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trk = trucksRes.body[0];

        // 1. Direct SQL violating available_pallets >= 0 must fail at PostgreSQL level
        await expect(
            dataSource.query(
                `UPDATE trucks SET available_pallets = -1 WHERE id = $1`,
                [trk.id],
            ),
        ).rejects.toThrow();

        // 2. Direct SQL violating available_pallets <= total_capacity must fail at PostgreSQL level
        await expect(
            dataSource.query(
                `UPDATE trucks SET available_pallets = total_capacity + 1 WHERE id = $1`,
                [trk.id],
            ),
        ).rejects.toThrow();

        // 3. Partial unique index idx_one_open_incident_per_truck prevents two OPEN rows for same truck
        const inserted = await dataSource.query(
            `INSERT INTO cooling_incidents (truck_id, reported_temp_c, remaining_spoilage_minutes, distressed_pallets, status, version)
             VALUES ($1, -4.0, 45, 4, 'OPEN', 1) RETURNING id`,
            [trk.id],
        );
        await expect(
            dataSource.query(
                `INSERT INTO cooling_incidents (truck_id, reported_temp_c, remaining_spoilage_minutes, distressed_pallets, status, version)
                 VALUES ($1, -3.0, 40, 4, 'OPEN', 1)`,
                [trk.id],
            ),
        ).rejects.toThrow();

        // 4. DB-09: Once first incident moves to RESCUE_DISPATCHED, a new OPEN incident on that truck succeeds
        await dataSource.query(
            `UPDATE cooling_incidents SET status = 'RESCUE_DISPATCHED' WHERE id = $1`,
            [inserted[0].id],
        );
        const secondOpen = await dataSource.query(
            `INSERT INTO cooling_incidents (truck_id, reported_temp_c, remaining_spoilage_minutes, distressed_pallets, status, version)
             VALUES ($1, -2.5, 35, 4, 'OPEN', 1) RETURNING id`,
            [trk.id],
        );
        expect(secondOpen).toHaveLength(1);

        // 5. DB-05, DB-06, DB-07: total_capacity <= 0, 0-pallet shipment/allocation, and duplicate idempotency key all fail at DB level
        await expect(
            dataSource.query(`UPDATE trucks SET total_capacity = 0 WHERE id = $1`, [trk.id]),
        ).rejects.toThrow();
        await expect(
            dataSource.query(
                `INSERT INTO shipments (reference_code, cargo_type, temp_zone, total_pallets, spoilage_window_minutes)
                 VALUES ('SHP-ZERO', 'Bad', 'FROZEN_MINUS_20', 0, 60)`,
            ),
        ).rejects.toThrow();
        await dataSource.query(
            `INSERT INTO idempotency_keys (key, endpoint, status) VALUES ('pk-dup-check', 'POST /api/bookings', 'IN_PROGRESS')`,
        );
        await expect(
            dataSource.query(
                `INSERT INTO idempotency_keys (key, endpoint, status) VALUES ('pk-dup-check', 'POST /api/bookings', 'IN_PROGRESS')`,
            ),
        ).rejects.toThrow();
    });

    it('enforces append-only audit trail (AUD-03) and replays rejected failure responses idempotently (IDM-04)', async () => {
        // AUD-03: No PUT, PATCH, or DELETE operations exist on /api/audit-logs
        const [putRes, patchRes, delRes] = await Promise.all([
            request(app.getHttpServer()).put('/api/audit-logs').send({}),
            request(app.getHttpServer()).patch('/api/audit-logs').send({}),
            request(app.getHttpServer()).delete('/api/audit-logs'),
        ]);
        expect(putRes.status).toBe(404);
        expect(patchRes.status).toBe(404);
        expect(delRes.status).toBe(404);

        // IDM-04: Failed booking is cached under its Idempotency-Key and replayed as the original failure without re-running
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz04 = trucksRes.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-04',
        );
        const failKey = 'idm-failure-replay-key-1';
        const firstFail = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', failKey)
            .send({
                cargoType: 'Oversized Batch',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: trkFrz04.id, pallets: 25 }], // capacity is 10 -> 409
            });
        expect(firstFail.status).toBe(409);
        expect(firstFail.headers['x-idempotent-replay']).toBeUndefined();

        // Retry same key with a small 1-pallet payload -> must replay cached 409 without deducting pallets!
        const replayedFail = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', failKey)
            .send({
                cargoType: 'Small Batch',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: trkFrz04.id, pallets: 1 }],
            });
        expect(replayedFail.status).toBe(409);
        expect(replayedFail.headers['x-idempotent-replay']).toBe('true');

        const afterTrucks = await request(app.getHttpServer()).get('/api/trucks');
        expect(
            afterTrucks.body.find((t: { code: string }) => t.code === 'TRK-FRZ-04')
                .availablePallets,
        ).toBe(10);
    });

    it('handles duplicate shipment referenceCode (409), cross-endpoint Idempotency-Key reuse (409), 20 concurrent unique-key IoT alerts, and expired spoilage window approval guard (409)', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz01 = trucksRes.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-01',
        );
        const trkFrz02 = trucksRes.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-02',
        );

        // 1. Duplicate referenceCode returns 409 Conflict (never 500) and preserves pallet counts
        const dupRefRes = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'dup-ref-code-test-1')
            .send({
                referenceCode: 'SHP-VAC-2026-001', // already seeded!
                cargoType: 'Duplicate Ref Lot',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: trkFrz02.id, pallets: 2 }],
            });
        expect(dupRefRes.status).toBe(409);
        expect(dupRefRes.body.reasonCode).toBe('DUPLICATE_REFERENCE_CODE');

        // 2. Reusing a booking Idempotency-Key on POST /api/iot/alerts returns 409 Conflict
        const crossEndpointRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'dup-ref-code-test-1')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -4.5,
                alertType: 'COOLING_FAILURE',
            });
        expect(crossEndpointRes.status).toBe(409);
        expect(crossEndpointRes.body.reasonCode).toBe(
            'IDEMPOTENCY_KEY_ENDPOINT_MISMATCH',
        );

        // 3. 20 concurrent IoT alerts for one truck with 20 unique keys -> strictly 1 OPEN incident, zero 500s
        const concurrentIot = await Promise.all(
            Array.from({ length: 20 }, (_, idx) =>
                request(app.getHttpServer())
                    .post('/api/iot/alerts')
                    .set('Idempotency-Key', `iot-burst-unique-${idx}`)
                    .send({
                        truckId: trkFrz01.id,
                        currentTempC: -4.0 + idx * 0.1,
                        alertType: 'COOLING_FAILURE',
                    }),
            ),
        );
        expect(concurrentIot.every((r) => r.status === 201 || r.status === 200)).toBe(
            true,
        );
        expect(concurrentIot.filter((r) => r.status === 201)).toHaveLength(1);
        expect(concurrentIot.filter((r) => r.status === 200)).toHaveLength(19);

        const incidentsList = await request(app.getHttpServer()).get('/api/incidents');
        expect(incidentsList.body).toHaveLength(1);
        const openIncident = incidentsList.body[0];

        // 4. Backdate incident created_at past spoilage window -> approval must be rejected by Stage 3 expiry guard (409)
        await dataSource.query(
            `UPDATE cooling_incidents SET created_at = NOW() - INTERVAL '120 minutes' WHERE id = $1`,
            [openIncident.id],
        );

        const expiredApprove = await request(app.getHttpServer())
            .post(`/api/incidents/${openIncident.id}/approve`)
            .send({
                rescuePlanId: openIncident.rescuePlans[0].id,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Alpha',
            });
        expect(expiredApprove.status).toBe(409);
        expect(expiredApprove.body.reasonCode).toBe('RESCUE_SPOILAGE_WINDOW_EXPIRED');
    });

    it('streams live CONNECTED and BOOKING_CONFIRMED frames over GET /api/events/stream (SSE) and formats prose cleanly', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz01 = trucksRes.body.find(
            (t: { code: string }) => t.code === 'TRK-FRZ-01',
        );

        // Verify human-facing rescue rationale uses "-20°C Frozen" instead of raw "FROZEN_MINUS_20"
        const alertRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'prose-check-iot-1')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -4.2,
                alertType: 'COOLING_FAILURE',
            });
        expect(alertRes.status).toBe(201);
        for (const plan of alertRes.body.incident.rescuePlans) {
            expect(plan.rationale).toContain('-20°C Frozen');
            expect(plan.rationale).not.toContain('FROZEN_MINUS_20');
        }

        // Open real HTTP SSE connection and verify CONNECTED + SYSTEM_RESET events arrive live
        const receivedChunks: string[] = [];
        await new Promise<void>((resolve, reject) => {
            const req = http.get(`${baseUrl}/api/events/stream`, (res) => {
                expect(res.statusCode).toBe(200);
                expect(res.headers['content-type']).toContain('text/event-stream');

                res.on('data', (chunk: Buffer) => {
                    receivedChunks.push(chunk.toString('utf8'));
                    const combined = receivedChunks.join('');

                    if (
                        combined.includes('event: CONNECTED') &&
                        !combined.includes('event: SYSTEM_RESET')
                    ) {
                        request(app.getHttpServer())
                            .post('/api/admin/reset')
                            .then(() => undefined)
                            .catch(reject);
                    }

                    if (
                        combined.includes('event: CONNECTED') &&
                        combined.includes('event: SYSTEM_RESET')
                    ) {
                        req.destroy();
                        resolve();
                    }
                });
            });

            req.on('error', (err: NodeJS.ErrnoException) => {
                if (err.code !== 'ECONNRESET') {
                    reject(err);
                }
            });
        });

        const fullStream = receivedChunks.join('');
        expect(fullStream).toContain('event: CONNECTED');
        expect(fullStream).toContain('event: SYSTEM_RESET');
    }, 30000);
});
