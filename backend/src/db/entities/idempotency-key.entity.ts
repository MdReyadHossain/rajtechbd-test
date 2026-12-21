import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryColumn,
    UpdateDateColumn,
} from 'typeorm';
import { IdempotencyStatus } from '../enums/cold-chain.enums';

@Entity({ name: 'idempotency_keys' })
export class IdempotencyKey {
    @PrimaryColumn({ type: 'varchar', length: 128 })
    key!: string;

    @Column({ type: 'varchar', length: 100 })
    endpoint!: string;

    @Column({
        type: 'enum',
        enum: IdempotencyStatus,
        enumName: 'idempotency_status_enum',
        default: IdempotencyStatus.IN_PROGRESS,
    })
    status!: IdempotencyStatus;

    @Column({ name: 'response_status', type: 'integer', nullable: true })
    responseStatus!: number | null;

    @Column({ name: 'response_body', type: 'jsonb', nullable: true })
    responseBody!: Record<string, unknown> | null;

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
}
