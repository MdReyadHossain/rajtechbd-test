import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AuditLog } from '../../db/entities/audit-log.entity';
import { AuditQueryDto } from './DTOs/audit-query.dto';

export interface CreateAuditLogInput {
    eventType: string;
    actor: string;
    entityType: string;
    entityId: string;
    version?: number | null;
    details: Record<string, unknown>;
}

@Injectable()
export class AuditRepository {
    constructor(private readonly dataSource: DataSource) {}

    async insertWithManager(
        manager: EntityManager,
        input: CreateAuditLogInput,
    ): Promise<AuditLog> {
        const repo = manager.getRepository(AuditLog);
        const record = repo.create({
            eventType: input.eventType,
            actor: input.actor,
            entityType: input.entityType,
            entityId: input.entityId,
            version: input.version ?? null,
            details: input.details,
        });
        return repo.save(record);
    }

    /**
     * Uses an independent QueryRunner & transaction so rolled-back outer transactions
     * (e.g., split-booking rollbacks, idempotency conflicts, override races) never erase
     * the audit trail record.
     */
    async insertIndependent(input: CreateAuditLogInput): Promise<AuditLog> {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const saved = await this.insertWithManager(queryRunner.manager, input);
            await queryRunner.commitTransaction();
            return saved;
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    async findLatest(query: AuditQueryDto): Promise<AuditLog[]> {
        const qb = this.dataSource
            .getRepository(AuditLog)
            .createQueryBuilder('audit')
            .orderBy('audit.createdAt', 'DESC')
            .take(query.limit ?? 100);

        if (query.eventType) {
            qb.andWhere('audit.eventType = :eventType', {
                eventType: query.eventType,
            });
        }

        if (query.entityType) {
            qb.andWhere('audit.entityType = :entityType', {
                entityType: query.entityType,
            });
        }

        return qb.getMany();
    }
}
