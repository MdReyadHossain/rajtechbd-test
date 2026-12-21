import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    ArrayMinSize,
    IsArray,
    IsEnum,
    IsInt,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
    MinLength,
    ValidateNested,
} from 'class-validator';
import { TempZone } from '../../../db/enums/cold-chain.enums';

export class BookingLegDto {
    @ApiProperty({
        description: 'Target refrigerated truck UUID',
        example: '11111111-1111-4111-8111-111111111111',
    })
    @IsUUID()
    truckId!: string;

    @ApiProperty({
        description: 'Number of pallets requested on this truck',
        example: 4,
        minimum: 1,
    })
    @IsInt()
    @Min(1)
    pallets!: number;
}

export class CreateBookingDto {
    @ApiProperty({
        description: 'Type of cold-chain cargo',
        example: 'mRNA Vaccines',
    })
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    cargoType!: string;

    @ApiProperty({
        description: 'Required temperature zone',
        enum: TempZone,
        example: TempZone.FROZEN_MINUS_20,
    })
    @IsEnum(TempZone)
    tempZone!: TempZone;

    @ApiProperty({
        description: 'One or more truck legs (multiple legs form an atomic split-shipment)',
        type: [BookingLegDto],
    })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => BookingLegDto)
    legs!: BookingLegDto[];

    @ApiPropertyOptional({
        description: 'Cargo spoilage window in minutes (default 60)',
        example: 45,
        default: 60,
    })
    @IsOptional()
    @IsInt()
    @Min(10)
    @Max(1440)
    spoilageWindowMinutes?: number;

    @ApiPropertyOptional({
        description: 'Optional unique shipment reference code (auto-generated if omitted)',
        example: 'SHP-ERP-2026-1001',
    })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    referenceCode?: string;

    @ApiPropertyOptional({
        description: 'Optional ERP/warehouse actor identifier for audit logs',
        example: 'ERP-WH-01',
        default: 'ERP-API',
    })
    @IsOptional()
    @IsString()
    @MaxLength(80)
    actor?: string;

    @ApiPropertyOptional({
        description: 'Optional idempotency key fallback if not passed in Idempotency-Key header',
    })
    @IsOptional()
    @IsString()
    @MaxLength(128)
    idempotencyKey?: string;
}
