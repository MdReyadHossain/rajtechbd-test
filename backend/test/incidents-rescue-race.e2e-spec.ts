import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/HttpExceptionFilter';
import { TempZone, TruckStatus } from '../src/db/enums/cold-chain.enums';

interface TruckDto {
    id: string;
    code: string;
    tempZone: TempZone;
    totalCapacity: number;
    availablePallets: number;
    bookedPallets: number;
    status: TruckStatus;
}

interface RescuePlanDto {
    id: string;
    rank: number;
    aiScore: number;
    etaMinutes: number;
    status: string;
    rationale: string;
    allocationsJson: Array<{
        truckId: string;
        truckCode: string;
        pallets: number;
        etaMinutes: number;
    }>;
    deterministicChecksJson: {
        tempMatch: boolean;
        capacityVerified: boolean;
        withinSpoilageWindow: boolean;
    };
}

interface IncidentDto {
    id: string;
    truckId: string;
    status: string;
    version: number;
    distressedPallets: number;
    remainingSpoilageMinutes: number;
    approvedPlanId: string | null;
    approvedBy: string | null;
    rescuePlans: RescuePlanDto[];
}

describe('Milestone 4 Cooling Failures, Local AI Rescue & Dispatcher Override Race (PostgreSQL Integration)', () => {
    let app: INestApplication;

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

    it('POST /api/iot/alerts opens incident with ranked local AI rescue plans, enforces idempotency & active deduplication', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz01 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-01')!;

        // 1. Trigger cooling failure
        const alertRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'iot-alert-frz01-001')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -5.2,
                alertType: 'COOLING_FAILURE',
                actor: 'IOT-SENSOR-01',
            });

        expect(alertRes.status).toBe(201);
        expect(alertRes.body.deduplicated).toBe(false);

        const incident = alertRes.body.incident as IncidentDto;
        expect(incident.status).toBe('OPEN');
        expect(incident.version).toBe(1);
        expect(incident.distressedPallets).toBe(6);
        expect(incident.remainingSpoilageMinutes).toBe(45);
        expect(incident.rescuePlans.length).toBeGreaterThanOrEqual(2);

        // Verify all rescue plans passed deterministic checks & strictly chose FROZEN trucks
        for (const plan of incident.rescuePlans) {
            expect(plan.deterministicChecksJson).toEqual({
                tempMatch: true,
                capacityVerified: true,
                withinSpoilageWindow: true,
            });
            expect(plan.etaMinutes).toBeLessThan(incident.remainingSpoilageMinutes);
            expect(plan.rationale.length).toBeGreaterThan(20);
            for (const leg of plan.allocationsJson) {
                expect(leg.truckCode.startsWith('TRK-FRZ-')).toBe(true);
            }
        }

        // 2. Exact same Idempotency-Key -> cached replay with X-Idempotent-Replay: true
        const replayRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'iot-alert-frz01-001')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -5.2,
                alertType: 'COOLING_FAILURE',
            });
        expect(replayRes.status).toBe(201);
        expect(replayRes.headers['x-idempotent-replay']).toBe('true');
        expect(replayRes.body.incident.id).toBe(incident.id);

        // 3. Different Idempotency-Key on already-OPEN truck -> deduplicated (200 OK, no 2nd incident)
        const dedupRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'iot-alert-frz01-002')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -3.8,
                alertType: 'COOLING_FAILURE',
            });
        expect(dedupRes.status).toBe(200);
        expect(dedupRes.body.deduplicated).toBe(true);
        expect(dedupRes.body.incident.id).toBe(incident.id);

        const listRes = await request(app.getHttpServer()).get('/api/incidents');
        expect(listRes.status).toBe(200);
        expect(listRes.body).toHaveLength(1);
    }, 30000);

    it('simultaneous competing dispatcher approvals: exactly one 200 OK, one 409 Conflict, zero double-dispatch, both audited', async () => {
        const initialTrucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const initialTrucks = initialTrucksRes.body as TruckDto[];
        const initialCapByTruckId = new Map(
            initialTrucks.map((t) => [t.id, t.availablePallets]),
        );
        const trkFrz01 = initialTrucks.find((t) => t.code === 'TRK-FRZ-01')!;

        // Open cooling failure on TRK-FRZ-01 (generates 3 ranked rescue plans)
        const alertRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'iot-race-alert-001')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -4.1,
                alertType: 'COOLING_FAILURE',
            });
        expect(alertRes.status).toBe(201);

        const incident = alertRes.body.incident as IncidentDto;
        expect(incident.rescuePlans.length).toBeGreaterThanOrEqual(2);
        const planA = incident.rescuePlans[0];
        const planB = incident.rescuePlans[1];
        expect(planA.allocationsJson[0].truckId).not.toBe(planB.allocationsJson[0].truckId);

        // Fire two competing approvals at the exact same millisecond with expectedVersion = 1
        const [resAlpha, resBeta] = await Promise.all([
            request(app.getHttpServer())
                .post(`/api/incidents/${incident.id}/approve`)
                .send({
                    rescuePlanId: planA.id,
                    expectedVersion: 1,
                    dispatcherName: 'Dispatcher_Alpha',
                }),
            request(app.getHttpServer())
                .post(`/api/incidents/${incident.id}/approve`)
                .send({
                    rescuePlanId: planB.id,
                    expectedVersion: 1,
                    dispatcherName: 'Dispatcher_Beta',
                }),
        ]);

        const responses = [resAlpha, resBeta];
        const winners = responses.filter((r) => r.status === 200);
        const losers = responses.filter((r) => r.status === 409);

        expect(winners).toHaveLength(1);
        expect(losers).toHaveLength(1);

        const winner = winners[0];
        const loser = losers[0];

        expect(winner.body.previousVersion).toBe(1);
        expect(winner.body.newVersion).toBe(2);
        expect(loser.body.reasonCode).toBe('OPTIMISTIC_LOCK_CONFLICT');
        expect(loser.body.currentVersion).toBe(2);
        expect(loser.body.approvedBy).toBe(winner.body.dispatcherName);

        // Verify ZERO double-dispatched trucks:
        // Only the winning plan's rescue truck lost 6 pallets; losing plan's truck is 100% untouched!
        const winningPlan =
            winner.body.approvedPlan.id === planA.id ? planA : planB;
        const losingPlan =
            winner.body.approvedPlan.id === planA.id ? planB : planA;

        const afterTrucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const afterTrucks = afterTrucksRes.body as TruckDto[];

        const winningTruckId = winningPlan.allocationsJson[0].truckId;
        const losingTruckId = losingPlan.allocationsJson[0].truckId;

        const afterWinningTruck = afterTrucks.find((t) => t.id === winningTruckId)!;
        const afterLosingTruck = afterTrucks.find((t) => t.id === losingTruckId)!;
        const afterDistressedTruck = afterTrucks.find((t) => t.id === trkFrz01.id)!;

        expect(afterWinningTruck.availablePallets).toBe(
            initialCapByTruckId.get(winningTruckId)! - 6,
        );
        expect(afterLosingTruck.availablePallets).toBe(
            initialCapByTruckId.get(losingTruckId)!,
        );
        expect(afterDistressedTruck.status).toBe(TruckStatus.RESCUE_IN_PROGRESS);

        // Verify BOTH winning RESCUE_APPROVED and losing OVERRIDE_CONFLICT_REJECTED are permanently in audit_logs
        const [approvedAudits, conflictAudits] = await Promise.all([
            request(app.getHttpServer()).get('/api/audit-logs?eventType=RESCUE_APPROVED'),
            request(app.getHttpServer()).get(
                '/api/audit-logs?eventType=OVERRIDE_CONFLICT_REJECTED',
            ),
        ]);

        expect(approvedAudits.status).toBe(200);
        expect(approvedAudits.body).toHaveLength(1);
        expect(approvedAudits.body[0].actor).toBe(winner.body.dispatcherName);
        expect(approvedAudits.body[0].version).toBe(2);

        expect(conflictAudits.status).toBe(200);
        expect(conflictAudits.body).toHaveLength(1);
        expect(conflictAudits.body[0].actor).not.toBe(winner.body.dispatcherName);
        expect(conflictAudits.body[0].version).toBe(2);
    }, 30000);

    it('Stage 3 commit guard rejects approval when rescue truck capacity was consumed after triage and rolls back cleanly', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trkFrz01 = (trucksRes.body as TruckDto[]).find((t) => t.code === 'TRK-FRZ-01')!;

        const alertRes = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'iot-stage3-guard-001')
            .send({
                truckId: trkFrz01.id,
                currentTempC: -3.5,
                alertType: 'COOLING_FAILURE',
            });
        expect(alertRes.status).toBe(201);

        const incident = alertRes.body.incident as IncidentDto;
        const plan1 = incident.rescuePlans[0];
        const plan2 = incident.rescuePlans[1];
        const plan1TruckId = plan1.allocationsJson[0].truckId;

        // Drain plan1's truck capacity via a concurrent booking so it has < 6 pallets left
        const truckBefore = (trucksRes.body as TruckDto[]).find((t) => t.id === plan1TruckId)!;
        const drainPallets = truckBefore.availablePallets - 2;
        const bookRes = await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'drain-before-rescue-001')
            .send({
                cargoType: 'Competing Urgent Order',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: plan1TruckId, pallets: drainPallets }],
            });
        expect(bookRes.status).toBe(201);

        // Attempting to approve plan1 must fail Stage 3 re-verification (409) and keep incident OPEN at v1
        const failedApprove = await request(app.getHttpServer())
            .post(`/api/incidents/${incident.id}/approve`)
            .send({
                rescuePlanId: plan1.id,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher_GuardTest',
            });
        expect(failedApprove.status).toBe(409);
        expect(failedApprove.body.reasonCode).toBe('RESCUE_INSUFFICIENT_CAPACITY');

        // Incident must still be OPEN at version 1, allowing fallback approval of plan2!
        const fallbackApprove = await request(app.getHttpServer())
            .post(`/api/incidents/${incident.id}/approve`)
            .send({
                rescuePlanId: plan2.id,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher_Fallback',
            });
        expect(fallbackApprove.status).toBe(200);
        expect(fallbackApprove.body.newVersion).toBe(2);
    }, 30000);

    it('handles same-plan race (APR-03), re-approval at v2 (APR-05), 2-truck split rescue partial failure (APR-08), mismatched plan ID (APR-10), and SEVERE_DELAY alerts', async () => {
        const trucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const trucks = trucksRes.body as TruckDto[];
        const trkChl01 = trucks.find((t) => t.code === 'TRK-CHL-01')!; // 5 pallets aboard

        // 1. Trigger SEVERE_DELAY alert (traffic delay pushing cargo toward spoilage window)
        const delayAlert = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'severe-delay-chl01-1')
            .send({
                truckId: trkChl01.id,
                currentTempC: 7.4,
                alertType: 'SEVERE_DELAY',
                remainingSpoilageMinutes: 45,
            });
        expect(delayAlert.status).toBe(201);
        const incident1 = delayAlert.body.incident as IncidentDto;
        const samePlan = incident1.rescuePlans[0];

        // 2. APR-10: Approving with an unknown/mismatched rescuePlanId returns 422 without changing state
        const wrongPlanRes = await request(app.getHttpServer())
            .post(`/api/incidents/${incident1.id}/approve`)
            .send({
                rescuePlanId: '00000000-0000-4000-8000-000000000999',
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Alpha',
            });
        expect(wrongPlanRes.status).toBe(422);

        // 3. APR-03: Two simultaneous approvals of the EXACT SAME plan -> 1x 200, 1x 409, pallets deducted once
        const rescueTruckId = samePlan.allocationsJson[0].truckId;
        const capBefore = trucks.find((t) => t.id === rescueTruckId)!.availablePallets;

        const [sameA, sameB] = await Promise.all([
            request(app.getHttpServer())
                .post(`/api/incidents/${incident1.id}/approve`)
                .send({
                    rescuePlanId: samePlan.id,
                    expectedVersion: 1,
                    dispatcherName: 'Dispatcher Alpha',
                }),
            request(app.getHttpServer())
                .post(`/api/incidents/${incident1.id}/approve`)
                .send({
                    rescuePlanId: samePlan.id,
                    expectedVersion: 1,
                    dispatcherName: 'Dispatcher Beta',
                }),
        ]);
        expect([sameA.status, sameB.status].sort()).toEqual([200, 409]);

        const afterSameRace = await request(app.getHttpServer()).get('/api/trucks');
        const rescueTruckAfter = (afterSameRace.body as TruckDto[]).find(
            (t) => t.id === rescueTruckId,
        )!;
        expect(rescueTruckAfter.availablePallets).toBe(capBefore - 5);

        // 4. APR-05: Approving an already-dispatched incident again EVEN with expectedVersion: 2 -> 409 Conflict
        const reApproveAtV2 = await request(app.getHttpServer())
            .post(`/api/incidents/${incident1.id}/approve`)
            .send({
                rescuePlanId: samePlan.id,
                expectedVersion: 2,
                dispatcherName: 'Dispatcher Gamma',
            });
        expect(reApproveAtV2.status).toBe(409);

        // 5. APR-08: Force a 2-truck split rescue plan on Frozen fleet, drain leg 2, and prove leg 1 is 100% untouched on rollback
        await request(app.getHttpServer()).post('/api/admin/reset');
        const freshTrucksRes = await request(app.getHttpServer()).get('/api/trucks');
        const freshTrucks = freshTrucksRes.body as TruckDto[];
        const frz01 = freshTrucks.find((t) => t.code === 'TRK-FRZ-01')!; // 6 distressed pallets
        const frz02 = freshTrucks.find((t) => t.code === 'TRK-FRZ-02')!; // 12 avail -> leave 4
        const frz03 = freshTrucks.find((t) => t.code === 'TRK-FRZ-03')!; // 12 avail -> leave 4
        const frz04 = freshTrucks.find((t) => t.code === 'TRK-FRZ-04')!; // 10 avail -> leave 0

        await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'prep-split-rescue-drain')
            .send({
                cargoType: 'Capacity Tightener',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [
                    { truckId: frz02.id, pallets: 8 },
                    { truckId: frz03.id, pallets: 8 },
                    { truckId: frz04.id, pallets: 10 },
                ],
            });

        // Now no single frozen truck can hold 6 pallets (frz02=4, frz03=4, frz04=0) -> planner must generate a 2-truck split plan!
        const splitAlert = await request(app.getHttpServer())
            .post('/api/iot/alerts')
            .set('Idempotency-Key', 'split-rescue-alert-1')
            .send({
                truckId: frz01.id,
                currentTempC: -3.2,
                alertType: 'BREAKDOWN',
            });
        expect(splitAlert.status).toBe(201);
        const splitIncident = splitAlert.body.incident as IncidentDto;
        const splitPlan = splitIncident.rescuePlans.find(
            (p) => p.allocationsJson.length === 2,
        )!;
        expect(splitPlan).toBeDefined();

        // Drain 3 pallets from the second leg of the split rescue plan so leg 1 fits (4) but leg 2 fails!
        const leg1Id = splitPlan.allocationsJson[0].truckId;
        const leg2Id = splitPlan.allocationsJson[1].truckId;
        await request(app.getHttpServer())
            .post('/api/bookings')
            .set('Idempotency-Key', 'drain-split-rescue-leg2')
            .send({
                cargoType: 'Late Competing Booking',
                tempZone: TempZone.FROZEN_MINUS_20,
                legs: [{ truckId: leg2Id, pallets: 3 }],
            });

        const midCheck = await request(app.getHttpServer()).get('/api/trucks');
        const leg1CapBefore = (midCheck.body as TruckDto[]).find((t) => t.id === leg1Id)!.availablePallets;
        const leg2CapBefore = (midCheck.body as TruckDto[]).find((t) => t.id === leg2Id)!.availablePallets;

        const failedSplitApprove = await request(app.getHttpServer())
            .post(`/api/incidents/${splitIncident.id}/approve`)
            .send({
                rescuePlanId: splitPlan.id,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher SplitGuard',
            });
        expect(failedSplitApprove.status).toBe(409);
        expect(failedSplitApprove.body.reasonCode).toBe('RESCUE_INSUFFICIENT_CAPACITY');

        const afterSplitFail = await request(app.getHttpServer()).get('/api/trucks');
        expect(
            (afterSplitFail.body as TruckDto[]).find((t) => t.id === leg1Id)!.availablePallets,
        ).toBe(leg1CapBefore);
        expect(
            (afterSplitFail.body as TruckDto[]).find((t) => t.id === leg2Id)!.availablePallets,
        ).toBe(leg2CapBefore);
    }, 35000);
});
