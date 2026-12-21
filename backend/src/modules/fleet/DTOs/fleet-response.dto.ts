import { ApiProperty } from '@nestjs/swagger';
import { TempZone, TruckStatus } from '../../../db/enums/cold-chain.enums';

export class HubResponseDto {
    @ApiProperty()
    id!: string;

    @ApiProperty({ example: 'HUB-DHK' })
    code!: string;

    @ApiProperty({ example: 'Dhaka Central Cold Hub' })
    name!: string;

    @ApiProperty({ example: 23.8103 })
    lat!: number;

    @ApiProperty({ example: 90.4125 })
    lng!: number;
}

export class ActiveAllocationSummaryDto {
    @ApiProperty()
    id!: string;

    @ApiProperty()
    shipmentId!: string;

    @ApiProperty({ example: 'SHP-VAC-2026-001' })
    referenceCode!: string;

    @ApiProperty({ example: 'mRNA Vaccines' })
    cargoType!: string;

    @ApiProperty({ example: 6 })
    pallets!: number;

    @ApiProperty({ example: 45 })
    spoilageWindowMinutes!: number;
}

export class TruckResponseDto {
    @ApiProperty()
    id!: string;

    @ApiProperty({ example: 'TRK-FRZ-01' })
    code!: string;

    @ApiProperty({ enum: TempZone })
    tempZone!: TempZone;

    @ApiProperty({ example: -20.4 })
    currentTempC!: number;

    @ApiProperty({ example: 14 })
    totalCapacity!: number;

    @ApiProperty({ example: 8 })
    availablePallets!: number;

    @ApiProperty({ example: 6 })
    bookedPallets!: number;

    @ApiProperty({ example: 43 })
    utilizationPct!: number;

    @ApiProperty({ enum: TruckStatus })
    status!: TruckStatus;

    @ApiProperty({ nullable: true, type: HubResponseDto })
    originHub!: HubResponseDto | null;

    @ApiProperty({ nullable: true, type: HubResponseDto })
    destinationHub!: HubResponseDto | null;

    @ApiProperty({ example: 23.4607 })
    currentLat!: number;

    @ApiProperty({ example: 91.1809 })
    currentLng!: number;

    @ApiProperty()
    updatedAt!: Date;

    @ApiProperty({ type: [ActiveAllocationSummaryDto] })
    activeAllocations!: ActiveAllocationSummaryDto[];
}
