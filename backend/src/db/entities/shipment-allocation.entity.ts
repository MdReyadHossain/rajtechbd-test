import {
    Check,
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';
import { Shipment } from './shipment.entity';
import { Truck } from './truck.entity';

@Entity({ name: 'shipment_allocations' })
@Check('chk_shipment_allocations_pallets_positive', '"pallets" > 0')
export class ShipmentAllocation {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'shipment_id', type: 'uuid' })
    shipmentId!: string;

    @ManyToOne(() => Shipment, (shipment) => shipment.allocations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'shipment_id' })
    shipment?: Shipment;

    @Column({ name: 'truck_id', type: 'uuid' })
    truckId!: string;

    @ManyToOne(() => Truck, (truck) => truck.allocations)
    @JoinColumn({ name: 'truck_id' })
    truck?: Truck;

    @Column({ type: 'integer' })
    pallets!: number;

    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive!: boolean;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    createdAt!: Date;
}
