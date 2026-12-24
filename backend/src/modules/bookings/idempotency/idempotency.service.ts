import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { IdempotencyStatus } from '../../../db/enums/cold-chain.enums';
import { AuditService } from '../../audit/audit.service';
import { IdempotencyRepository } from './idempotency.repository';

export interface IdempotencyHandlerResult<T extends Record<string, unknown>> {
    statusCode: number;
    body: T;
    completedInTx?: boolean;
}

export interface IdempotencyExecutionResult<T extends Record<string, unknown>> {
    statusCode: number;
    body: T;
    replayed: boolean;
}

export interface IdempotencyExecuteOptions<T extends Record<string, unknown>> {
    key: string;
    endpoint: string;
    actor?: string;
    waitForInFlightMs?: number;
    pollIntervalMs?: number;
    handler: (helpers: {
        markCompletedInTx: (
            manager: EntityManager,
            statusCode: number,
            body: T,
        ) => Promise<void>;
    }) => Promise<IdempotencyHandlerResult<T>>;
}

@Injectable()
export class IdempotencyService {
    constructor(
        private readonly idempotencyRepository: IdempotencyRepository,
        private readonly auditService: AuditService,
    ) {}

    async execute<T extends Record<string, unknown>>(
        options: IdempotencyExecuteOptions<T>,
    ): Promise<IdempotencyExecutionResult<T>> {
        const trimmedKey = options.key?.trim();
        if (!trimmedKey) {
            throw new BadRequestException('Idempotency-Key header is required');
        }
        if (trimmedKey.length > 128) {
            throw new BadRequestException('Idempotency-Key must be at most 128 characters');
        }

        const claimed = await this.idempotencyRepository.tryClaim(trimmedKey, options.endpoint);

        if (claimed) {
            let markedInTx = false;
            try {
                const result = await options.handler({
                    markCompletedInTx: async (manager, statusCode, body) => {
                        await this.idempotencyRepository.markCompleted(
                            trimmedKey,
                            statusCode,
                            body,
                            manager,
                        );
                        markedInTx = true;
                    },
                });

                if (!result.completedInTx && !markedInTx) {
                    await this.idempotencyRepository.markCompleted(
                        trimmedKey,
                        result.statusCode,
                        result.body,
                    );
                }

                return {
                    statusCode: result.statusCode,
                    body: result.body,
                    replayed: false,
                };
            } catch (error) {
                if (!markedInTx) {
                    await this.idempotencyRepository.releaseInProgressClaim(trimmedKey);
                }
                throw error;
            }
        }

        // Duplicate key detected — check completed cache or wait briefly for in-flight execution
        const waitMs = options.waitForInFlightMs ?? 3000;
        const pollMs = options.pollIntervalMs ?? 25;
        const deadline = Date.now() + waitMs;

        while (true) {
            const existing = await this.idempotencyRepository.findByKey(trimmedKey);

            if (existing && existing.endpoint && existing.endpoint !== options.endpoint) {
                throw new ConflictException({
                    message: 'Request protection key was already used for a different operation',
                    reasonCode: 'IDEMPOTENCY_KEY_ENDPOINT_MISMATCH',
                });
            }

            if (existing && existing.status === IdempotencyStatus.COMPLETED) {
                const statusCode = existing.responseStatus ?? 200;
                const body = (existing.responseBody ?? {}) as T;

                await this.auditService.logIndependent({
                    eventType: 'IDEMPOTENT_REPLAY',
                    actor: options.actor ?? 'API_CLIENT',
                    entityType: 'IDEMPOTENCY_KEY',
                    entityId: trimmedKey,
                    details: {
                        endpoint: options.endpoint,
                        replayedStatusCode: statusCode,
                    },
                });

                return {
                    statusCode,
                    body,
                    replayed: true,
                };
            }

            if (!existing || Date.now() >= deadline) {
                throw new ConflictException({
                    message: 'Idempotency-Key currently in progress, retry shortly',
                    idempotencyKey: trimmedKey,
                    status: IdempotencyStatus.IN_PROGRESS,
                });
            }

            await new Promise((resolve) => setTimeout(resolve, pollMs));
        }
    }
}
