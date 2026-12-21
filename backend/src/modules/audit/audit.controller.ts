import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditLog } from '../../db/entities/audit-log.entity';
import { AuditQueryDto } from './DTOs/audit-query.dto';
import { AuditService } from './audit.service';

@ApiTags('audit-logs')
@Controller('api/audit-logs')
export class AuditController {
    constructor(private readonly auditService: AuditService) {}

    @Get()
    @ApiOperation({ summary: 'Fetch append-only immutable audit trail (latest first)' })
    async getAuditLogs(@Query() query: AuditQueryDto): Promise<AuditLog[]> {
        return this.auditService.findLatest(query);
    }
}
