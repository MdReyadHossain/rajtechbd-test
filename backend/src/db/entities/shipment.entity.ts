import {
    Check,
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
} from 'typeorm';
import { ShipmentStatus, TempZone } from '../enums/cold-chain.enums';
import { ShipmentAllocation } from './shipment-allocation.entity';

@Entity({ name: 'shipments' })
@Check('chk_shipments_total_pallets_positive', '"total_pallets" > 0')
export class Shipment {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'reference_code', type: 'varchar', length: 50, unique: true })
    referenceCode!: string;

    @Column({ name: 'cargo_type', type: 'varchar', length: 100 })
    cargoType!: string;

    @Column({
        name: 'temp_zone',
        type: 'enum',
        enum: TempZone,
        enumName: 'temp_zone_enum',
    })
    tempZone!: TempZone;

    @Column({ name: 'total_pallets', type: 'integer' })
    totalPallets!: number;

    @Column({ name: 'spoilage_window_minutes', type: 'integer', default: 60 })
    spoilageWindowMinutes!: number;

    @Column({
        type: 'enum',
        enum: ShipmentStatus,
        enumName: 'shipment_status_enum',
        default: ShipmentStatus.CONFIRMED,
    })
    status!: ShipmentStatus;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    createdAt!: Date;

    @OneToMany(() => ShipmentAllocation, (allocation) => allocation.shipment)
    allocations?: ShipmentAllocation[];
}
