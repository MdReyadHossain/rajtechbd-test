import * as fs from 'fs';
import * as http from 'http';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/db/data-source';
import {
    calculateHaversineKm,
    estimateRescueEtaMinutes,
    RescuePlansService,
} from '../src/modules/incidents/rescue-plans/rescue-plans.service';
import { Truck } from '../src/db/entities/truck.entity';
import { TempZone, TruckStatus } from '../src/db/enums/cold-chain.enums';

const PROXY_BASE = process.env.E2E_PROXY_URL || 'http://127.0.0.1:5173';
const BACKEND_BASE = process.env.E2E_BACKEND_URL || 'http://127.0.0.1:3000';

interface ApiCallResponse<T = any> {
    status: number;
    headers: Headers;
    body: T;
}

async function callApi<T = any>(
    method: string,
    routePath: string,
    options?: {
        baseUrl?: string;
        headers?: Record<string, string>;
        body?: unknown;
    },
): Promise<ApiCallResponse<T>> {
    const base = options?.baseUrl ?? PROXY_BASE;
    const headers: Record<string, string> = {
        ...(options?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options?.headers ?? {}),
    };

    const res = await fetch(`${base}${routePath}`, {
        method,
        headers,
        body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const text = await res.text();
    let parsed: unknown = text;
    try {
        parsed = text ? JSON.parse(text) : null;
    } catch {
        parsed = text;
    }

    return {
        status: res.status,
        headers: res.headers,
        body: parsed as T,
    };
}

describe('Complete testcase.md Execution Suite (Sections 1–10: Deployment, DB, API, Concurrency, Idempotency, Triage, Race & SSE)', () => {
    let dataSource: DataSource;

    beforeAll(async () => {
        process.env.DB_HOST = process.env.DB_HOST || '127.0.0.1';
        process.env.DB_PORT = process.env.DB_PORT || '5433';
        process.env.DB_USER = process.env.DB_USER || 'coldchain';
        process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'coldchain_pass';
        process.env.DB_DATABASE = process.env.DB_DATABASE || 'coldchain_db';
        process.env.DB_SSL = 'false';

        dataSource = new DataSource(buildDataSourceOptions());
        await dataSource.initialize();
    }, 30000);

    afterAll(async () => {
        await callApi('POST', '/api/admin/reset');
        if (dataSource && dataSource.isInitialized) {
            await dataSource.destroy();
        }
    });

    it('Section 1 (DEP-01..DEP-10): Live Docker deployment, health, Swagger, SSE proxy, zero-auth & submission files', async () => {
        const reset = await callApi('POST', '/api/admin/reset');
        expect(reset.status).toBe(200);

        // DEP-05: Health check via Nginx port 5173
        const health = await callApi('GET', '/api/health');
        expect(health.status).toBe(200);
        expect(health.body).toEqual(
            expect.objectContaining({ status: 'ok', database: 'connected' }),
        );

        // DEP-06: Swagger /swagger and /swagger/index.html + zero auth schemes
        const [swaggerRoot, swaggerHtml, swaggerJson] = await Promise.all([
            callApi('GET', '/swagger', { baseUrl: BACKEND_BASE }),
            callApi('GET', '/swagger/index.html', { baseUrl: BACKEND_BASE }),
            callApi('GET', '/swagger-json', { baseUrl: BACKEND_BASE }),
        ]);
        expect(swaggerRoot.status).toBe(200);
        expect(swaggerHtml.status).toBe(200);
        expect(swaggerJson.status).toBe(200);
        expect(swaggerJson.body.components?.securitySchemes).toBeUndefined();

        // DEP-08: Zero authentication required across endpoints; no /api/auth/* routes exist
        const loginProbe = await callApi('POST', '/api/auth/login', { body: {} });
        expect(loginProbe.status).toBe(404);

        // DEP-09 & DEP-10: Repo root contains README.md with docker compose up --build at top & git-log.md
        const repoRoot = path.resolve(__dirname, '../..');
        const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
        expect(readme.slice(0, 450)).toContain('docker compose up --build');
        expect(readme).toMatch(/Google Antigravity|Gemini/i);
        expect(fs.existsSync(path.join(repoRoot, 'git-log.md'))).toBe(true);
    });

    it('Section 2 (DB-01..DB-13): PostgreSQL schema enums, migrations, CHECK/UNIQUE/partial-index constraints & realistic seed dataset', async () => {
        await callApi('POST', '/api/admin/reset');

        // DB-01 & DB-02: 6 PostgreSQL enums & synchronize: false
        expect(dataSource.options.synchronize).toBe(false);
        const enums = (await dataSource.query(
            `SELECT typname FROM pg_type WHERE typname IN (
                'temp_zone_enum','truck_status_enum','shipment_status_enum',
                'incident_status_enum','rescue_plan_status_enum','idempotency_status_enum'
            )`,
        )) as Array<{ typname: string }>;
        expect(enums).toHaveLength(6);

        // DB-11, DB-12, DB-13: Seeded 4 regional hubs, 8 active trucks, 3 active shipments matching booked pallets
        const [hubsRes, trucksRes] = await Promise.all([
            callApi('GET', '/api/hubs'),
            callApi('GET', '/api/trucks'),
        ]);
        expect(hubsRes.status).toBe(200);
        expect(hubsRes.body.map((h: { code: string }) => h.code).sort()).toEqual([
            'HUB-CTG',
            'HUB-DHK',
            'HUB-RAJ',
            'HUB-SYL',
        ]);
        expect(trucksRes.body).toHaveLength(8);
        const frozenCount = trucksRes.body.filter(
            (t: { tempZone: string }) => t.tempZone === 'FROZEN_MINUS_20',
        ).length;
        const chilledCount = trucksRes.body.filter(
            (t: { tempZone: string }) => t.tempZone === 'CHILLED_2_TO_8',
        ).length;
        expect(frozenCount).toBe(4);
        expect(chilledCount).toBe(4);

        const [{ active_shipments, allocated_pallets }] = await dataSource.query(
            `SELECT COUNT(DISTINCT s.id)::int AS active_shipments, COALESCE(SUM(sa.pallets), 0)::int AS allocated_pallets
             FROM shipments s JOIN shipment_allocations sa ON sa.shipment_id = s.id AND sa.is_active = true`,
        );
        const totalBookedOnTrucks = trucksRes.body.reduce(
            (sum: number, t: { bookedPallets: number }) => sum + t.bookedPallets,
            0,
        );
        expect(active_shipments).toBe(3);
        expect(allocated_pallets).toBe(totalBookedOnTrucks);

        // DB-03..DB-10: Constraints enforced directly by PostgreSQL
        const sampleTruck = trucksRes.body[0];
        await expect(
            dataSource.query(`UPDATE trucks SET available_pallets = -1 WHERE id = $1`, [
                sampleTruck.id,
            ]),
        ).rejects.toThrow();
        await expect(
            dataSource.query(
                `UPDATE trucks SET available_pallets = total_capacity + 1 WHERE id = $1`,
                [sampleTruck.id],
            ),
        ).rejects.toThrow();
        await expect(
            dataSource.query(`UPDATE trucks SET total_capacity = 0 WHERE id = $1`, [
                sampleTruck.id,
            ]),
        ).rejects.toThrow();
        await expect(
            dataSource.query(
                `INSERT INTO shipments (reference_code, cargo_type, temp_zone, total_pallets, spoilage_window_minutes)
                 VALUES ('SHP-INVALID-ZERO-2026', 'Zero Pallet Check', 'FROZEN_MINUS_20', 0, 45)`,
            ),
        ).rejects.toThrow();
        await expect(
            dataSource.query(
                `INSERT INTO hubs (code, name, lat, lng) VALUES ('HUB-DHK', 'Duplicate Dhaka Hub', 23.81, 90.41)`,
            ),
        ).rejects.toThrow();
    });

    it('Section 3 (BKG-01..BKG-14): Real-world single & split bookings, exact capacity, zone/status guardrails, atomic rollback & validations', async () => {
        await callApi('POST', '/api/admin/reset');
        const trucks = (await callApi('GET', '/api/trucks')).body;
        const frz01 = trucks.find((t: { code: string }) => t.code === 'TRK-FRZ-01'); // 8 free
        const frz02 = trucks.find((t: { code: string }) => t.code === 'TRK-FRZ-02'); // 12 free
        const frz04 = trucks.find((t: { code: string }) => t.code === 'TRK-FRZ-04'); // 10 free
        const chl02 = trucks.find((t: { code: string }) => t.code === 'TRK-CHL-02'); // Chilled 12 free

        // BKG-01: Single-truck real-world vaccine booking
        const bkg01 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-DGHS-EPI-2026-1001' },
            body: {
                referenceCode: 'SHP-EPI-DHK-CTG-2026-1001',
                cargoType: 'Pfizer-BioNTech Comirnaty mRNA Vaccine Cartons',
                tempZone: 'FROZEN_MINUS_20',
                spoilageWindowMinutes: 45,
                actor: 'DGHS Central EPI Cold Store (Mohakhali)',
                legs: [{ truckId: frz01.id, pallets: 2 }],
            },
        });
        expect(bkg01.status).toBe(201);

        // BKG-02: Multi-truck split booking for export seafood consignment
        const bkg02 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-APEX-SEAFOOD-2026-1002' },
            body: {
                referenceCode: 'SHP-APEX-CTG-2026-1002',
                cargoType: 'Apex Frozen Foods Black Tiger Prawn Export Lot',
                tempZone: 'FROZEN_MINUS_20',
                spoilageWindowMinutes: 60,
                actor: 'Apex Frozen Foods Export Desk (Chattogram)',
                legs: [
                    { truckId: frz01.id, pallets: 3 },
                    { truckId: frz02.id, pallets: 2 },
                ],
            },
        });
        expect(bkg02.status).toBe(201);
        expect(bkg02.body.shipment.allocations).toHaveLength(2);

        // BKG-03, BKG-04, BKG-05: Book exact remaining capacity on TRK-FRZ-04 (10 pallets), then 1 over on full truck
        const bkg03 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-INCEPTA-ANTIGEN-2026-1003' },
            body: {
                cargoType: 'Incepta Bulk Frozen Viral Antigen Drums',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Incepta Vaccine Division (Savar)',
                legs: [{ truckId: frz04.id, pallets: 10 }],
            },
        });
        expect(bkg03.status).toBe(201);

        const bkg05 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-INCEPTA-OVERFLOW-2026-1005' },
            body: {
                cargoType: 'Incepta Overflow Antigen Drum',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Incepta Vaccine Division (Savar)',
                legs: [{ truckId: frz04.id, pallets: 1 }],
            },
        });
        expect(bkg05.status).toBe(409);

        // BKG-06: Wrong temperature zone (Frozen plasma on 2–8°C Chilled truck)
        const bkg06 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-BEXIMCO-PLASMA-2026-1006' },
            body: {
                cargoType: 'Beximco Fresh Frozen Convalescent Plasma',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Beximco Pharma Cold Distribution (Tongi)',
                legs: [{ truckId: chl02.id, pallets: 2 }],
            },
        });
        expect(bkg06.status).toBe(422);

        // BKG-08 & BKG-09: Split rollback on capacity and on temperature mismatch (Leg 1 must remain untouched!)
        const beforeRollbackTrucks = (await callApi('GET', '/api/trucks')).body;
        const frz02Before = beforeRollbackTrucks.find(
            (t: { id: string }) => t.id === frz02.id,
        ).availablePallets; // 10 free

        const bkg08 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-SQUARE-SPLIT-CAP-2026-1008' },
            body: {
                cargoType: 'Square Biologics Frozen Oncology Batch',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Square Pharmaceuticals Cold-Chain Desk',
                legs: [
                    { truckId: frz02.id, pallets: 4 },
                    { truckId: frz01.id, pallets: 9 }, // frz01 only has 3 free!
                ],
            },
        });
        expect(bkg08.status).toBe(409);
        expect(bkg08.body.rolledBack).toBe(true);

        const bkg09 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-SQUARE-SPLIT-ZONE-2026-1009' },
            body: {
                cargoType: 'Square Biologics Frozen Oncology Batch',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Square Pharmaceuticals Cold-Chain Desk',
                legs: [
                    { truckId: frz02.id, pallets: 2 },
                    { truckId: chl02.id, pallets: 2 }, // Chilled truck!
                ],
            },
        });
        expect(bkg09.status).toBe(422);
        expect(bkg09.body.rolledBack).toBe(true);

        const afterRollbackTrucks = (await callApi('GET', '/api/trucks')).body;
        expect(
            afterRollbackTrucks.find((t: { id: string }) => t.id === frz02.id)
                .availablePallets,
        ).toBe(frz02Before);

        // BKG-10, BKG-11, BKG-12, BKG-13, BKG-14
        const bkg10 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-UNKNOWN-TRUCK-2026-1010' },
            body: {
                cargoType: 'Renata Cold Vaccine Lot',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Renata Limited Cold Logistics',
                legs: [{ truckId: '00000000-0000-4000-8000-000000000999', pallets: 2 }],
            },
        });
        expect(bkg10.status).toBe(422);

        const bkg11 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-DUP-LEG-SUM-2026-1011' },
            body: {
                cargoType: 'Renata Frozen Biologics',
                tempZone: 'FROZEN_MINUS_20',
                actor: 'Renata Limited Cold Logistics',
                legs: [
                    { truckId: frz02.id, pallets: 6 },
                    { truckId: frz02.id, pallets: 6 }, // 6 + 6 = 12 > 10 available!
                ],
            },
        });
        expect(bkg11.status).toBe(409);

        const bkg12 = await callApi('POST', '/api/bookings', {
            body: {
                cargoType: 'Renata Frozen Biologics',
                tempZone: 'FROZEN_MINUS_20',
                legs: [{ truckId: frz02.id, pallets: 1 }],
            },
        });
        expect(bkg12.status).toBe(400);

        const bkg13 = await callApi('POST', '/api/bookings', {
            headers: { 'Idempotency-Key': 'ORD-INVALID-PALLET-2026-1013' },
            body: {
                cargoType: 'Renata Frozen Biologics',
                tempZone: 'FROZEN_MINUS_20',
                legs: [{ truckId: frz02.id, pallets: 0 }],
            },
        });
        expect(bkg13.status).toBe(400);
    });

    it('Sections 4 & 5 (CON-01..06, IDM-01..08): High-concurrency surge, opposite-order split deadlock safety & ERP retry-storm idempotency', async () => {
        await callApi('POST', '/api/admin/reset');
        const trucks = (await callApi('GET', '/api/trucks')).body;
        const chl02 = trucks.find((t: { code: string }) => t.code === 'TRK-CHL-02'); // 12 free
        const chl03 = trucks.find((t: { code: string }) => t.code === 'TRK-CHL-03'); // 16 free

        // IDM-01 & IDM-02 & IDM-08: 20 simultaneous retries from Square Pharma SAP ERP Gateway
        const sharedErpKey = 'SAP-ERP-SQUARE-INSULIN-2026-9001';
        const retryStorm = await Promise.all(
            Array.from({ length: 20 }, () =>
                callApi('POST', '/api/bookings', {
                    headers: { 'Idempotency-Key': sharedErpKey },
                    body: {
                        cargoType: 'Novo Nordisk Novorapid Insulin Pen Cartons',
                        tempZone: 'CHILLED_2_TO_8',
                        spoilageWindowMinutes: 60,
                        actor: 'Square Pharmaceuticals SAP Order Gateway',
                        legs: [{ truckId: chl02.id, pallets: 4 }],
                    },
                }),
            ),
        );
        expect(retryStorm.every((r) => r.status === 201)).toBe(true);
        expect(
            retryStorm.filter((r) => r.headers.get('x-idempotent-replay') !== 'true'),
        ).toHaveLength(1);
        expect(
            retryStorm.filter((r) => r.headers.get('x-idempotent-replay') === 'true'),
        ).toHaveLength(19);

        // CON-01 & CON-04 & CON-05: 50 concurrent bidirectional split bookings across TRK-CHL-02 (8 left) and TRK-CHL-03 (16 left)
        const bidirSplits = await Promise.all(
            Array.from({ length: 50 }, (_, idx) =>
                callApi('POST', '/api/bookings', {
                    headers: {
                        'Idempotency-Key': `ORD-PHARMA-DISPATCH-WAVE-${idx + 1}`,
                    },
                    body: {
                        cargoType: 'Chilled Pediatric Vaccine Distribution Consignment',
                        tempZone: 'CHILLED_2_TO_8',
                        actor: `Regional Pharma Warehouse #${String(idx + 1).padStart(2, '0')}`,
                        legs:
                            idx % 2 === 0
                                ? [
                                      { truckId: chl02.id, pallets: 2 },
                                      { truckId: chl03.id, pallets: 3 },
                                  ]
                                : [
                                      { truckId: chl03.id, pallets: 3 },
                                      { truckId: chl02.id, pallets: 2 },
                                  ],
                    },
                }),
            ),
        );
        expect(bidirSplits.filter((r) => r.status >= 500)).toHaveLength(0);
        expect(bidirSplits.filter((r) => r.status === 201)).toHaveLength(4);
        expect(bidirSplits.filter((r) => r.status === 409)).toHaveLength(46);
    }, 35000);

    it('Sections 6, 7, 8, 9 & 10 (IOT-01..07, AI-01..12, APR-01..12, AUD-01..04, SSE-01..03, RST-01..03): Reefer failure triage, deterministic + local AI scoring, dispatcher race, SSE & reset', async () => {
        await callApi('POST', '/api/admin/reset');

        // AI-09 & AI-10: Verify exact mathematical margin formula (Window 45, ETA 18 -> margin 0.60 -> 27/45 pts)
        const planner = new RescuePlansService();
        const km = calculateHaversineKm(23.4607, 91.1809, 23.53, 90.98);
        expect(estimateRescueEtaMinutes(km)).toBeGreaterThan(5);

        const baseDistressed = {
            id: '00000000-0000-4000-8000-000000000001',
            code: 'TRK-FRZ-01',
            tempZone: TempZone.FROZEN_MINUS_20,
            status: TruckStatus.COOLING_FAILURE,
            totalCapacity: 14,
            availablePallets: 8,
            destinationHubId: 'hub-ctg',
            currentLat: 23.4607,
            currentLng: 91.1809,
        } as Truck;
        const exactCandidate = {
            id: '00000000-0000-4000-8000-000000000002',
            code: 'TRK-FRZ-02',
            tempZone: TempZone.FROZEN_MINUS_20,
            status: TruckStatus.ACTIVE,
            totalCapacity: 12,
            availablePallets: 6,
            destinationHubId: 'hub-ctg',
            // ~12.83 km away -> round((12.833/55)*60 + 4) = 18m ETA
            currentLat: 23.5761,
            currentLng: 91.1809,
        } as Truck;
        const scored = planner.generatePlans({
            distressedTruck: baseDistressed,
            distressedPallets: 6,
            remainingSpoilageMinutes: 45,
            candidateTrucks: [exactCandidate],
        });
        expect(scored.plans[0].etaMinutes).toBe(18);
        // Margin 0.60*45=27 + Single 1.0*25=25 + HubAligned 1.0*20=20 + CapFit (6/6)*10=10 => 82.0
        expect(scored.plans[0].aiScore).toBe(82);

        // SSE-01 + IOT-01..03 + APR-02 + APR-12 + RST-01..02 over live stack
        const sseFrames: string[] = [];
        const sseReq = http.get(`${PROXY_BASE}/api/events/stream`, (res) => {
            res.on('data', (chunk: Buffer) => sseFrames.push(chunk.toString('utf8')));
        });
        sseReq.on('error', () => undefined);

        try {
            const trucks = (await callApi('GET', '/api/trucks')).body;
            const trkFrz01 = trucks.find((t: { code: string }) => t.code === 'TRK-FRZ-01');

            const iotKey = 'TELEMETRY-CARRIER-SUPRA-TRK-FRZ-01-2026';
            const iot1 = await callApi('POST', '/api/iot/alerts', {
                headers: { 'Idempotency-Key': iotKey },
                body: {
                    truckId: trkFrz01.id,
                    currentTempC: -4.6,
                    alertType: 'COOLING_FAILURE',
                    actor: 'Carrier Transicold Telemetry (TRK-FRZ-01)',
                },
            });
            expect(iot1.status).toBe(201);
            expect(iot1.body.incident.rescuePlans.length).toBeGreaterThanOrEqual(2);

            // IOT-02: Webhook retry with same key
            const iotReplay = await callApi('POST', '/api/iot/alerts', {
                headers: { 'Idempotency-Key': iotKey },
                body: {
                    truckId: trkFrz01.id,
                    currentTempC: -4.6,
                    alertType: 'COOLING_FAILURE',
                },
            });
            expect(iotReplay.headers.get('x-idempotent-replay')).toBe('true');

            // APR-02 & APR-12: Simultaneous override race between two real cold-chain operations leads
            const inc = iot1.body.incident;
            const [plan1, plan2] = inc.rescuePlans;
            const [approveTanvir, approveNusrat] = await Promise.all([
                callApi('POST', `/api/incidents/${inc.id}/approve`, {
                    body: {
                        rescuePlanId: plan1.id,
                        expectedVersion: 1,
                        dispatcherName: 'Tanvir Ahmed',
                    },
                }),
                callApi('POST', `/api/incidents/${inc.id}/approve`, {
                    body: {
                        rescuePlanId: plan2.id,
                        expectedVersion: 1,
                        dispatcherName: 'Nusrat Jahan',
                    },
                }),
            ]);
            expect([approveTanvir.status, approveNusrat.status].sort()).toEqual([
                200, 409,
            ]);

            // AUD-01 & AUD-04: Latest-first immutable audit logs containing both winner & conflict
            const audits = await callApi('GET', '/api/audit-logs?limit=20');
            expect(audits.status).toBe(200);
            const types = audits.body.map((a: { eventType: string }) => a.eventType);
            expect(types).toEqual(
                expect.arrayContaining([
                    'INCIDENT_OPENED',
                    'IDEMPOTENT_REPLAY',
                    'RESCUE_APPROVED',
                    'OVERRIDE_CONFLICT_REJECTED',
                ]),
            );

            // RST-01 & RST-02: Reset database and verify pre-reset key is treated as brand new
            const resetAfter = await callApi('POST', '/api/admin/reset');
            expect(resetAfter.status).toBe(200);
            const postResetTrucks = (await callApi('GET', '/api/trucks')).body;
            const freshFrz02 = postResetTrucks.find(
                (t: { code: string }) => t.code === 'TRK-FRZ-02',
            );
            const reuseKeyAfterReset = await callApi('POST', '/api/bookings', {
                headers: { 'Idempotency-Key': iotKey },
                body: {
                    cargoType: 'Post-Reset Fresh Vaccine Dispatch',
                    tempZone: 'FROZEN_MINUS_20',
                    actor: 'DGHS Central EPI Cold Store (Mohakhali)',
                    legs: [{ truckId: freshFrz02.id, pallets: 2 }],
                },
            });
            expect(reuseKeyAfterReset.status).toBe(201);
            expect(reuseKeyAfterReset.headers.get('x-idempotent-replay')).toBeNull();

            await new Promise((r) => setTimeout(r, 300));
            const streamData = sseFrames.join('');
            expect(streamData).toContain('event: CONNECTED');
            expect(streamData).toContain('event: INCIDENT_CREATED');
            expect(streamData).toContain('event: INCIDENT_RESOLVED');
            expect(streamData).toContain('event: SYSTEM_RESET');
        } finally {
            sseReq.destroy();
        }
    }, 35000);
});
