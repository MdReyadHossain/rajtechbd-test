import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Hub } from './entities/hub.entity';
import { Truck } from './entities/truck.entity';
import { Shipment } from './entities/shipment.entity';
import { ShipmentAllocation } from './entities/shipment-allocation.entity';
import { AuditLog } from './entities/audit-log.entity';
import { ShipmentStatus, TempZone, TruckStatus } from './enums/cold-chain.enums';

export interface SeedSummary {
    seeded: boolean;
    hubs: number;
    trucks: number;
    shipments: number;
    allocations: number;
    auditLogs: number;
}

interface HubSeedInput {
    code: string;
    name: string;
    lat: number;
    lng: number;
}

interface TruckSeedInput {
    code: string;
    tempZone: TempZone;
    currentTempC: number;
    totalCapacity: number;
    originHubCode: string;
    destinationHubCode: string;
    currentLat: number;
    currentLng: number;
}

interface ShipmentSeedInput {
    referenceCode: string;
    cargoType: string;
    tempZone: TempZone;
    totalPallets: number;
    spoilageWindowMinutes: number;
    truckCode: string;
}

const HUB_SEEDS: HubSeedInput[] = [
    { code: 'HUB-DHK', name: 'Dhaka Central Cold Hub', lat: 23.8103, lng: 90.4125 },
    { code: 'HUB-CTG', name: 'Chattogram Port Cold Hub', lat: 22.3569, lng: 91.7832 },
    { code: 'HUB-SYL', name: 'Sylhet Northeast Cold Hub', lat: 24.8949, lng: 91.8687 },
    { code: 'HUB-RAJ', name: 'Rajshahi Agro Cold Hub', lat: 24.3745, lng: 88.6042 },
];

const TRUCK_SEEDS: TruckSeedInput[] = [
    // 4 Frozen (-20°C) trucks (capacities 10-16 pallets)
    {
        code: 'TRK-FRZ-01',
        tempZone: TempZone.FROZEN_MINUS_20,
        currentTempC: -20.4,
        totalCapacity: 14,
        originHubCode: 'HUB-DHK',
        destinationHubCode: 'HUB-CTG',
        currentLat: 23.4607,
        currentLng: 91.1809,
    },
    {
        code: 'TRK-FRZ-02',
        tempZone: TempZone.FROZEN_MINUS_20,
        currentTempC: -19.8,
        totalCapacity: 12,
        originHubCode: 'HUB-DHK',
        destinationHubCode: 'HUB-CTG',
        currentLat: 23.53,
        currentLng: 90.98,
    },
    {
        code: 'TRK-FRZ-03',
        tempZone: TempZone.FROZEN_MINUS_20,
        currentTempC: -20.1,
        totalCapacity: 16,
        originHubCode: 'HUB-CTG',
        destinationHubCode: 'HUB-DHK',
        currentLat: 23.38,
        currentLng: 91.28,
    },
    {
        code: 'TRK-FRZ-04',
        tempZone: TempZone.FROZEN_MINUS_20,
        currentTempC: -19.5,
        totalCapacity: 10,
        originHubCode: 'HUB-DHK',
        destinationHubCode: 'HUB-SYL',
        currentLat: 23.75,
        currentLng: 91.05,
    },
    // 4 Chilled (2-8°C) trucks (capacities 10-16 pallets)
    {
        code: 'TRK-CHL-01',
        tempZone: TempZone.CHILLED_2_TO_8,
        currentTempC: 4.1,
        totalCapacity: 14,
        originHubCode: 'HUB-DHK',
        destinationHubCode: 'HUB-RAJ',
        currentLat: 24.2513,
        currentLng: 89.9167,
    },
    {
        code: 'TRK-CHL-02',
        tempZone: TempZone.CHILLED_2_TO_8,
        currentTempC: 3.6,
        totalCapacity: 12,
        originHubCode: 'HUB-DHK',
        destinationHubCode: 'HUB-RAJ',
        currentLat: 24.18,
        currentLng: 90.02,
    },
    {
        code: 'TRK-CHL-03',
        tempZone: TempZone.CHILLED_2_TO_8,
        currentTempC: 4.8,
        totalCapacity: 16,
        originHubCode: 'HUB-RAJ',
        destinationHubCode: 'HUB-DHK',
        currentLat: 24.34,
        currentLng: 89.76,
    },
    {
        code: 'TRK-CHL-04',
        tempZone: TempZone.CHILLED_2_TO_8,
        currentTempC: 5.0,
        totalCapacity: 10,
        originHubCode: 'HUB-SYL',
        destinationHubCode: 'HUB-DHK',
        currentLat: 24.374,
        currentLng: 91.4155,
    },
];

const SHIPMENT_SEEDS: ShipmentSeedInput[] = [
    {
        referenceCode: 'SHP-VAC-2026-001',
        cargoType: 'mRNA Vaccines',
        tempZone: TempZone.FROZEN_MINUS_20,
        totalPallets: 6,
        spoilageWindowMinutes: 45,
        truckCode: 'TRK-FRZ-01',
    },
    {
        referenceCode: 'SHP-SEA-2026-002',
        cargoType: 'Export Frozen Prawns',
        tempZone: TempZone.FROZEN_MINUS_20,
        totalPallets: 4,
        spoilageWindowMinutes: 60,
        truckCode: 'TRK-FRZ-03',
    },
    {
        referenceCode: 'SHP-BIO-2026-003',
        cargoType: 'Insulin Vials & Biologics',
        tempZone: TempZone.CHILLED_2_TO_8,
        totalPallets: 5,
        spoilageWindowMinutes: 50,
        truckCode: 'TRK-CHL-01',
    },
];

@Injectable()
export class SeedService {
    private readonly logger = new Logger(SeedService.name);

    constructor(private readonly dataSource: DataSource) {}

    async seedIfEmpty(): Promise<SeedSummary> {
        return this.dataSource.transaction(async (manager) => {
            const existingHubs = await manager.count(Hub);
            const existingTrucks = await manager.count(Truck);

            if (existingHubs > 0 && existingTrucks > 0) {
                const shipments = await manager.count(Shipment);
                const allocations = await manager.count(ShipmentAllocation);
                const auditLogs = await manager.count(AuditLog);
                this.logger.log(
                    `Seed skipped (already populated: ${existingHubs} hubs, ${existingTrucks} trucks, ${shipments} shipments).`,
                );
                return {
                    seeded: false,
                    hubs: existingHubs,
                    trucks: existingTrucks,
                    shipments,
                    allocations,
                    auditLogs,
                };
            }

            return this.populateSeedData(manager, 'SYSTEM_SEEDED');
        });
    }

    async resetAndSeed(): Promise<SeedSummary> {
        return this.dataSource.transaction(async (manager) => {
            await manager.query(`
                TRUNCATE TABLE
                    "rescue_plans",
                    "cooling_incidents",
                    "shipment_allocations",
                    "shipments",
                    "idempotency_keys",
                    "audit_logs",
                    "trucks",
                    "hubs"
                RESTART IDENTITY CASCADE
            `);

            return this.populateSeedData(manager, 'SYSTEM_RESET');
        });
    }

    private async populateSeedData(
        manager: EntityManager,
        auditEventType: 'SYSTEM_SEEDED' | 'SYSTEM_RESET',
    ): Promise<SeedSummary> {
        const hubRepo = manager.getRepository(Hub);
        const truckRepo = manager.getRepository(Truck);
        const shipmentRepo = manager.getRepository(Shipment);
        const allocationRepo = manager.getRepository(ShipmentAllocation);
        const auditRepo = manager.getRepository(AuditLog);

        const savedHubs = await hubRepo.save(
            HUB_SEEDS.map((hub) => hubRepo.create(hub)),
        );
        const hubsByCode = new Map<string, Hub>(
            savedHubs.map((hub) => [hub.code, hub]),
        );

        const bookedByTruckCode = new Map<string, number>();
        for (const shipment of SHIPMENT_SEEDS) {
            bookedByTruckCode.set(
                shipment.truckCode,
                (bookedByTruckCode.get(shipment.truckCode) ?? 0) + shipment.totalPallets,
            );
        }

        const savedTrucks = await truckRepo.save(
            TRUCK_SEEDS.map((truck) => {
                const originHub = hubsByCode.get(truck.originHubCode);
                const destinationHub = hubsByCode.get(truck.destinationHubCode);
                const bookedPallets = bookedByTruckCode.get(truck.code) ?? 0;

                return truckRepo.create({
                    code: truck.code,
                    tempZone: truck.tempZone,
                    currentTempC: truck.currentTempC,
                    totalCapacity: truck.totalCapacity,
                    availablePallets: truck.totalCapacity - bookedPallets,
                    status: TruckStatus.ACTIVE,
                    originHubId: originHub?.id ?? null,
                    destinationHubId: destinationHub?.id ?? null,
                    currentLat: truck.currentLat,
                    currentLng: truck.currentLng,
                });
            }),
        );
        const trucksByCode = new Map<string, Truck>(
            savedTrucks.map((truck) => [truck.code, truck]),
        );

        const savedShipments: Shipment[] = [];
        const savedAllocations: ShipmentAllocation[] = [];

        for (const seedShipment of SHIPMENT_SEEDS) {
            const truck = trucksByCode.get(seedShipment.truckCode);
            if (!truck) {
                throw new Error(`Seed truck ${seedShipment.truckCode} not found`);
            }

            const shipment = await shipmentRepo.save(
                shipmentRepo.create({
                    referenceCode: seedShipment.referenceCode,
                    cargoType: seedShipment.cargoType,
                    tempZone: seedShipment.tempZone,
                    totalPallets: seedShipment.totalPallets,
                    spoilageWindowMinutes: seedShipment.spoilageWindowMinutes,
                    status: ShipmentStatus.CONFIRMED,
                }),
            );
            savedShipments.push(shipment);

            const allocation = await allocationRepo.save(
                allocationRepo.create({
                    shipmentId: shipment.id,
                    truckId: truck.id,
                    pallets: seedShipment.totalPallets,
                    isActive: true,
                }),
            );
            savedAllocations.push(allocation);
        }

        await auditRepo.save(
            auditRepo.create({
                eventType: auditEventType,
                actor: 'SYSTEM',
                entityType: 'DATABASE',
                entityId: 'COLDCHAIN_SEED',
                version: 1,
                details: {
                    hubs: savedHubs.length,
                    trucks: savedTrucks.length,
                    shipments: savedShipments.length,
                    allocations: savedAllocations.length,
                },
            }),
        );

        this.logger.log(
            `Seeded cold-chain dataset (${auditEventType}): ${savedHubs.length} hubs, ${savedTrucks.length} trucks, ${savedShipments.length} shipments.`,
        );

        return {
            seeded: true,
            hubs: savedHubs.length,
            trucks: savedTrucks.length,
            shipments: savedShipments.length,
            allocations: savedAllocations.length,
            auditLogs: 1,
        };
    }
}
