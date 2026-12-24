import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsIn,
    IsInt,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

export class IotAlertDto {
    @ApiProperty({
        description: 'UUID of the refrigerated truck reporting the alert',
        example: '11111111-1111-4111-8111-111111111111',
    })
    @IsUUID()
    truckId!: string;

    @ApiProperty({
        description: 'Latest sensor temperature reading in Celsius',
        example: -4.5,
    })
    @IsNumber()
    currentTempC!: number;

    @ApiPropertyOptional({
        description:
            'Type of inbound disruption alert (mid-route cooling failure, severe traffic delay toward spoilage window, or mechanical breakdown)',
        enum: ['COOLING_FAILURE', 'SEVERE_DELAY', 'BREAKDOWN'],
        default: 'COOLING_FAILURE',
    })
    @IsOptional()
    @IsIn(['COOLING_FAILURE', 'SEVERE_DELAY', 'BREAKDOWN'])
    alertType?: 'COOLING_FAILURE' | 'SEVERE_DELAY' | 'BREAKDOWN';

    @ApiPropertyOptional({
        description:
            'Optional override for remaining spoilage window in minutes (defaults to tightest active shipment spoilage window)',
        example: 45,
    })
    @IsOptional()
    @IsInt()
    @Min(5)
    @Max(1440)
    remainingSpoilageMinutes?: number;

    @ApiPropertyOptional({
        description: 'Optional IoT sensor or simulator actor label',
        example: 'IOT-SENSOR-TRK-01',
        default: 'IOT-SENSOR',
    })
    @IsOptional()
    @IsString()
    @MaxLength(80)
    actor?: string;

    @ApiPropertyOptional({
        description: 'Optional Idempotency-Key fallback if not passed in header',
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    idempotencyKey?: string;
}
