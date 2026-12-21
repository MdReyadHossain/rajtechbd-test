import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Shipment } from '../../db/entities/shipment.entity';
import { ShipmentAllocation } from '../../db/entities/shipment-allocation.entity';
import { Truck } from '../../db/entities/truck.entity';
import { ShipmentStatus, TempZone } from '../../db/enums/cold-chain.enums';

@Injectable()
export class BookingsRepository {
    /**
     * Acquires row-level exclusive locks (`SELECT ... FOR UPDATE`) on all target trucks
     * in deterministic ascending UUID order to eliminate circular-wait deadlocks.
     */
    async lockTrucksInDeterministicOrder(
        manager: EntityManager,
        truckIds: string[],
    ): Promise<Truck[]> {
        const sortedTruckIds = [...new Set(truckIds)].sort((a, b) => a.localeCompare(b));
        if (sortedTruckIds.length === 0) {
            return [];
        }

        return manager
            .createQueryBuilder(Truck, 'truck')
            .setLock('pessimistic_write')
            .where('truck.id IN (:...ids)', { ids: sortedTruckIds })
            .orderBy('truck.id', 'ASC')
            .getMany();
    }

    async saveTrucks(manager: EntityManager, trucks: Truck[]): Promise<Truck[]> {
        return manager.getRepository(Truck).save(trucks);
    }

    async createShipment(
        manager: EntityManager,
        data: {
            referenceCode: string;
            cargoType: string;
            tempZone: TempZone;
            totalPallets: number;
            spoilageWindowMinutes: number;
        },
    ): Promise<Shipment> {
        const repo = manager.getRepository(Shipment);
        const shipment = repo.create({
            referenceCode: data.referenceCode,
            cargoType: data.cargoType,
            tempZone: data.tempZone,
            totalPallets: data.totalPallets,
            spoilageWindowMinutes: data.spoilageWindowMinutes,
            status: ShipmentStatus.CONFIRMED,
        });
        return repo.save(shipment);
    }

    async createAllocations(
        manager: EntityManager,
        shipmentId: string,
        legs: Array<{ truckId: string; pallets: number }>,
    ): Promise<ShipmentAllocation[]> {
        const repo = manager.getRepository(ShipmentAllocation);
        const entities = legs.map((leg) =>
            repo.create({
                shipmentId,
                truckId: leg.truckId,
                pallets: leg.pallets,
                isActive: true,
            }),
        );
        return repo.save(entities);
    }
}
