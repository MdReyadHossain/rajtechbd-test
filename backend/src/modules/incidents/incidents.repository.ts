import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CoolingIncident } from '../../db/entities/cooling-incident.entity';
import { ShipmentAllocation } from '../../db/entities/shipment-allocation.entity';
import { Truck } from '../../db/entities/truck.entity';
import { IncidentStatus, TruckStatus } from '../../db/enums/cold-chain.enums';

@Injectable()
export class IncidentsRepository {
    constructor(private readonly dataSource: DataSource) {}

    async lockTruckById(manager: EntityManager, truckId: string): Promise<Truck | null> {
        return manager
            .createQueryBuilder(Truck, 'truck')
            .setLock('pessimistic_write')
            .where('truck.id = :truckId', { truckId })
            .getOne();
    }

    async lockTrucksInDeterministicOrder(
        manager: EntityManager,
        truckIds: string[],
    ): Promise<Truck[]> {
        const sortedIds = [...new Set(truckIds)].sort((a, b) => a.localeCompare(b));
        if (sortedIds.length === 0) {
            return [];
        }

        return manager
            .createQueryBuilder(Truck, 'truck')
            .setLock('pessimistic_write')
            .where('truck.id IN (:...ids)', { ids: sortedIds })
            .orderBy('truck.id', 'ASC')
            .getMany();
    }

    async findTruckWithHubs(manager: EntityManager, truckId: string): Promise<Truck | null> {
        return manager.getRepository(Truck).findOne({
            where: { id: truckId },
            relations: { originHub: true, destinationHub: true },
        });
    }

    async findCandidateActiveTrucks(
        manager: EntityManager,
        excludeTruckId: string,
    ): Promise<Truck[]> {
        return manager
            .getRepository(Truck)
            .createQueryBuilder('truck')
            .leftJoinAndSelect('truck.originHub', 'originHub')
            .leftJoinAndSelect('truck.destinationHub', 'destinationHub')
            .where('truck.id != :excludeTruckId', { excludeTruckId })
            .andWhere('truck.status = :status', { status: TruckStatus.ACTIVE })
            .orderBy('truck.code', 'ASC')
            .getMany();
    }

    async findActiveAllocationsForTruck(
        manager: EntityManager,
        truckId: string,
    ): Promise<ShipmentAllocation[]> {
        return manager.getRepository(ShipmentAllocation).find({
            where: { truckId, isActive: true },
            relations: { shipment: true },
            order: { createdAt: 'ASC' },
        });
    }

    async findOpenIncidentForTruck(
        manager: EntityManager,
        truckId: string,
    ): Promise<CoolingIncident | null> {
        return manager.getRepository(CoolingIncident).findOne({
            where: { truckId, status: IncidentStatus.OPEN },
            relations: { rescuePlans: true, truck: true },
            order: { rescuePlans: { rank: 'ASC' } },
        });
    }

    async createOpenIncident(
        manager: EntityManager,
        data: {
            truckId: string;
            reportedTempC: number;
            remainingSpoilageMinutes: number;
            distressedPallets: number;
        },
    ): Promise<CoolingIncident> {
        const repo = manager.getRepository(CoolingIncident);
        const incident = repo.create({
            truckId: data.truckId,
            reportedTempC: data.reportedTempC,
            remainingSpoilageMinutes: data.remainingSpoilageMinutes,
            distressedPallets: data.distressedPallets,
            status: IncidentStatus.OPEN,
            version: 1,
        });
        return repo.save(incident);
    }

    /**
     * Optimistic concurrency conditional update:
     * Succeeds ONLY when `id`, `version`, and `status = 'OPEN'` match atomically.
     */
    async tryOptimisticApprove(
        manager: EntityManager,
        params: {
            incidentId: string;
            rescuePlanId: string;
            dispatcherName: string;
            expectedVersion: number;
        },
    ): Promise<CoolingIncident | null> {
        const result = await manager
            .createQueryBuilder()
            .update(CoolingIncident)
            .set({
                status: IncidentStatus.RESCUE_DISPATCHED,
                approvedPlanId: params.rescuePlanId,
                approvedBy: params.dispatcherName,
                version: () => '"version" + 1',
                updatedAt: () => 'NOW()',
            })
            .where('id = :id AND version = :expectedVersion AND status = :openStatus', {
                id: params.incidentId,
                expectedVersion: params.expectedVersion,
                openStatus: IncidentStatus.OPEN,
            })
            .returning('*')
            .execute();

        if ((result.affected ?? 0) !== 1 || !Array.isArray(result.raw) || result.raw.length !== 1) {
            return null;
        }

        const row = result.raw[0] as Record<string, unknown>;
        return {
            id: row.id as string,
            truckId: row.truck_id as string,
            reportedTempC: Number(row.reported_temp_c),
            remainingSpoilageMinutes: Number(row.remaining_spoilage_minutes),
            distressedPallets: Number(row.distressed_pallets),
            status: row.status as IncidentStatus,
            approvedPlanId: (row.approved_plan_id as string | null) ?? null,
            approvedBy: (row.approved_by as string | null) ?? null,
            version: Number(row.version),
            createdAt:
                row.created_at instanceof Date
                    ? row.created_at
                    : new Date(String(row.created_at)),
            updatedAt:
                row.updated_at instanceof Date
                    ? row.updated_at
                    : new Date(String(row.updated_at)),
        };
    }

    async findIncidentById(incidentId: string): Promise<CoolingIncident | null> {
        return this.dataSource.getRepository(CoolingIncident).findOne({
            where: { id: incidentId },
            relations: {
                truck: { originHub: true, destinationHub: true },
                rescuePlans: true,
            },
            order: {
                rescuePlans: { rank: 'ASC' },
            },
        });
    }

    async findAllIncidents(): Promise<CoolingIncident[]> {
        return this.dataSource
            .getRepository(CoolingIncident)
            .createQueryBuilder('incident')
            .leftJoinAndSelect('incident.truck', 'truck')
            .leftJoinAndSelect('truck.originHub', 'originHub')
            .leftJoinAndSelect('truck.destinationHub', 'destinationHub')
            .leftJoinAndSelect('incident.rescuePlans', 'rescuePlan')
            .orderBy(
                `CASE WHEN incident.status = 'OPEN' THEN 0 WHEN incident.status = 'RESCUE_DISPATCHED' THEN 1 ELSE 2 END`,
                'ASC',
            )
            .addOrderBy('incident.createdAt', 'DESC')
            .addOrderBy('rescuePlan.rank', 'ASC')
            .getMany();
    }
}
