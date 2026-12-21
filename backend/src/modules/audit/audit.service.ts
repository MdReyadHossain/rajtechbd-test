import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { AuditLog } from '../../db/entities/audit-log.entity';
import { AuditQueryDto } from './DTOs/audit-query.dto';
import { AuditRepository, CreateAuditLogInput } from './audit.repository';

@Injectable()
export class AuditService {
    constructor(private readonly auditRepository: AuditRepository) {}

    async logInTransaction(
        manager: EntityManager,
        input: CreateAuditLogInput,
    ): Promise<AuditLog> {
        return this.auditRepository.insertWithManager(manager, input);
    }

    async logIndependent(input: CreateAuditLogInput): Promise<AuditLog> {
        return this.auditRepository.insertIndependent(input);
    }

    async findLatest(query: AuditQueryDto): Promise<AuditLog[]> {
        return this.auditRepository.findLatest(query);
    }
}
