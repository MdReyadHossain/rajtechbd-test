import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { IncidentStatus } from '../enums/cold-chain.enums';
import { Truck } from './truck.entity';
import { RescuePlan } from './rescue-plan.entity';

@Entity({ name: 'cooling_incidents' })
@Index('idx_one_open_incident_per_truck', ['truckId'], {
    unique: true,
    where: `"status" = 'OPEN'`,
})
export class CoolingIncident {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'truck_id', type: 'uuid' })
    truckId!: string;

    @ManyToOne(() => Truck)
    @JoinColumn({ name: 'truck_id' })
    truck?: Truck;

    @Column({ name: 'reported_temp_c', type: 'double precision' })
    reportedTempC!: number;

    @Column({ name: 'remaining_spoilage_minutes', type: 'integer' })
    remainingSpoilageMinutes!: number;

    @Column({ name: 'distressed_pallets', type: 'integer' })
    distressedPallets!: number;

    @Column({
        type: 'enum',
        enum: IncidentStatus,
        enumName: 'incident_status_enum',
        default: IncidentStatus.OPEN,
    })
    status!: IncidentStatus;

    @Column({ name: 'approved_plan_id', type: 'uuid', nullable: true })
    approvedPlanId!: string | null;

    @Column({ name: 'approved_by', type: 'varchar', length: 80, nullable: true })
    approvedBy!: string | null;

    @Column({ type: 'integer', default: 1 })
    version!: number;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    createdAt!: Date;

    @UpdateDateColumn({
        name: 'updated_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    updatedAt!: Date;

    @OneToMany(() => RescuePlan, (plan) => plan.incident)
    rescuePlans?: RescuePlan[];
}
