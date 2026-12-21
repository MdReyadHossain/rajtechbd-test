import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Hub } from '../../db/entities/hub.entity';
import { Truck } from '../../db/entities/truck.entity';

@Injectable()
export class FleetRepository {
    constructor(private readonly dataSource: DataSource) {}

    async findAllHubs(): Promise<Hub[]> {
        return this.dataSource.getRepository(Hub).find({
            order: { code: 'ASC' },
        });
    }

    async findAllTrucks(): Promise<Truck[]> {
        return this.dataSource
            .getRepository(Truck)
            .createQueryBuilder('truck')
            .leftJoinAndSelect('truck.originHub', 'originHub')
            .leftJoinAndSelect('truck.destinationHub', 'destinationHub')
            .leftJoinAndSelect(
                'truck.allocations',
                'allocation',
                'allocation.isActive = :isActive',
                { isActive: true },
            )
            .leftJoinAndSelect('allocation.shipment', 'shipment')
            .orderBy('truck.code', 'ASC')
            .getMany();
    }
}
