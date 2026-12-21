import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';
import { RescuePlanStatus } from '../enums/cold-chain.enums';
import { CoolingIncident } from './cooling-incident.entity';

export interface RescuePlanAllocationItem {
    truckId: string;
    truckCode: string;
    pallets: number;
    etaMinutes: number;
}

export interface DeterministicChecksSummary {
    tempMatch: boolean;
    capacityVerified: boolean;
    withinSpoilageWindow: boolean;
}

@Entity({ name: 'rescue_plans' })
export class RescuePlan {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'incident_id', type: 'uuid' })
    incidentId!: string;

    @ManyToOne(() => CoolingIncident, (incident) => incident.rescuePlans, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'incident_id' })
    incident?: CoolingIncident;

    @Column({ type: 'integer' })
    rank!: number;

    @Column({ name: 'ai_score', type: 'double precision' })
    aiScore!: number;

    @Column({ name: 'eta_minutes', type: 'integer' })
    etaMinutes!: number;

    @Column({ name: 'allocations_json', type: 'jsonb' })
    allocationsJson!: RescuePlanAllocationItem[];

    @Column({ name: 'deterministic_checks_json', type: 'jsonb' })
    deterministicChecksJson!: DeterministicChecksSummary;

    @Column({ type: 'text' })
    rationale!: string;

    @Column({
        type: 'enum',
        enum: RescuePlanStatus,
        enumName: 'rescue_plan_status_enum',
        default: RescuePlanStatus.PROPOSED,
    })
    status!: RescuePlanStatus;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    createdAt!: Date;
}
