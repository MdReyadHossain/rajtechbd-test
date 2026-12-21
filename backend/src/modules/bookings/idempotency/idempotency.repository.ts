import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { IdempotencyKey } from '../../../db/entities/idempotency-key.entity';
import { IdempotencyStatus } from '../../../db/enums/cold-chain.enums';

@Injectable()
export class IdempotencyRepository {
    constructor(private readonly dataSource: DataSource) {}

    async tryClaim(key: string, endpoint: string): Promise<boolean> {
        const rows = (await this.dataSource.query(
            `
            INSERT INTO "idempotency_keys" ("key", "endpoint", "status")
            VALUES ($1, $2, $3)
            ON CONFLICT ("key") DO NOTHING
            RETURNING "key"
            `,
            [key, endpoint, IdempotencyStatus.IN_PROGRESS],
        )) as Array<{ key: string }>;

        return rows.length === 1;
    }

    async findByKey(key: string): Promise<IdempotencyKey | null> {
        return this.dataSource.getRepository(IdempotencyKey).findOne({
            where: { key },
        });
    }

    async markCompleted(
        key: string,
        responseStatus: number,
        responseBody: Record<string, unknown>,
        manager?: EntityManager,
    ): Promise<void> {
        const executor = manager ?? this.dataSource;
        await executor.query(
            `
            UPDATE "idempotency_keys"
            SET "status" = $2,
                "response_status" = $3,
                "response_body" = $4::jsonb,
                "updated_at" = NOW()
            WHERE "key" = $1
            `,
            [key, IdempotencyStatus.COMPLETED, responseStatus, JSON.stringify(responseBody)],
        );
    }

    async releaseInProgressClaim(key: string): Promise<void> {
        await this.dataSource
            .getRepository(IdempotencyKey)
            .delete({ key, status: IdempotencyStatus.IN_PROGRESS });
    }
}
