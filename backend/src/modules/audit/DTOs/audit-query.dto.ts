import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class AuditQueryDto {
    @ApiPropertyOptional({
        description: 'Filter by audit event type (e.g. BOOKING_CONFIRMED, SPLIT_ROLLBACK, IDEMPOTENT_REPLAY)',
        example: 'BOOKING_CONFIRMED',
    })
    @IsOptional()
    @IsString()
    eventType?: string;

    @ApiPropertyOptional({
        description: 'Filter by entity type (e.g. SHIPMENT, INCIDENT, DATABASE)',
        example: 'SHIPMENT',
    })
    @IsOptional()
    @IsString()
    entityType?: string;

    @ApiPropertyOptional({
        description: 'Maximum number of audit records to return (default 100, max 500)',
        example: 100,
        default: 100,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(500)
    limit?: number = 100;
}
