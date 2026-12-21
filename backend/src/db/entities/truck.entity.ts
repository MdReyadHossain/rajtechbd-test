import {
    Check,
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { TempZone, TruckStatus } from '../enums/cold-chain.enums';
import { Hub } from './hub.entity';
import { ShipmentAllocation } from './shipment-allocation.entity';

@Entity({ name: 'trucks' })
@Check('chk_trucks_total_capacity_positive', '"total_capacity" > 0')
@Check(
    'chk_trucks_available_pallets_bounds',
    '"available_pallets" >= 0 AND "available_pallets" <= "total_capacity"',
)
export class Truck {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 30, unique: true })
    code!: string;

    @Column({
        name: 'temp_zone',
        type: 'enum',
        enum: TempZone,
        enumName: 'temp_zone_enum',
    })
    tempZone!: TempZone;

    @Column({ name: 'current_temp_c', type: 'double precision' })
    currentTempC!: number;

    @Column({ name: 'total_capacity', type: 'integer' })
    totalCapacity!: number;

    @Column({ name: 'available_pallets', type: 'integer' })
    availablePallets!: number;

    @Column({
        type: 'enum',
        enum: TruckStatus,
        enumName: 'truck_status_enum',
        default: TruckStatus.ACTIVE,
    })
    status!: TruckStatus;

    @Column({ name: 'origin_hub_id', type: 'uuid', nullable: true })
    originHubId!: string | null;

    @ManyToOne(() => Hub, { nullable: true })
    @JoinColumn({ name: 'origin_hub_id' })
    originHub?: Hub | null;

    @Column({ name: 'destination_hub_id', type: 'uuid', nullable: true })
    destinationHubId!: string | null;

    @ManyToOne(() => Hub, { nullable: true })
    @JoinColumn({ name: 'destination_hub_id' })
    destinationHub?: Hub | null;

    @Column({ name: 'current_lat', type: 'double precision' })
    currentLat!: number;

    @Column({ name: 'current_lng', type: 'double precision' })
    currentLng!: number;

    @UpdateDateColumn({
        name: 'updated_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    updatedAt!: Date;

    @OneToMany(() => ShipmentAllocation, (allocation) => allocation.truck)
    allocations?: ShipmentAllocation[];
}
