import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'audit_logs' })
export class AuditLog {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'event_type', type: 'varchar', length: 60 })
    eventType!: string;

    @Column({ type: 'varchar', length: 80 })
    actor!: string;

    @Column({ name: 'entity_type', type: 'varchar', length: 50 })
    entityType!: string;

    @Column({ name: 'entity_id', type: 'varchar', length: 100 })
    entityId!: string;

    @Column({ type: 'integer', nullable: true })
    version!: number | null;

    @Column({ type: 'jsonb' })
    details!: Record<string, unknown>;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: () => 'NOW()',
    })
    createdAt!: Date;
}
