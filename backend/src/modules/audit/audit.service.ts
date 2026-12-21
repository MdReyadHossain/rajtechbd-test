import { Injectable, Optional } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { AuditLog } from '../../db/entities/audit-log.entity';
import { EventsService } from '../events/events.service';
import { AuditQueryDto } from './DTOs/audit-query.dto';
import { AuditRepository, CreateAuditLogInput } from './audit.repository';

@Injectable()
export class AuditService {
    constructor(
        private readonly auditRepository: AuditRepository,
        @Optional() private readonly eventsService?: EventsService,
    ) {}

    async logInTransaction(
        manager: EntityManager,
        input: CreateAuditLogInput,
    ): Promise<AuditLog> {
        return this.auditRepository.insertWithManager(manager, input);
    }

    async logIndependent(input: CreateAuditLogInput): Promise<AuditLog> {
        const saved = await this.auditRepository.insertIndependent(input);
        this.eventsService?.emit('AUDIT_LOG_CREATED', {
            id: saved.id,
            eventType: saved.eventType,
            actor: saved.actor,
            entityType: saved.entityType,
            entityId: saved.entityId,
            version: saved.version,
        });
        return saved;
    }

    async findLatest(query: AuditQueryDto): Promise<AuditLog[]> {
        return this.auditRepository.findLatest(query);
    }
}
