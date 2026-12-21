import { ApiProperty } from '@nestjs/swagger';

export class ResetResponseDto {
    @ApiProperty({ example: true })
    status!: boolean;

    @ApiProperty({ example: 'Database cleanly reset and re-seeded.' })
    message!: string;

    @ApiProperty({
        example: {
            seeded: true,
            hubs: 4,
            trucks: 8,
            shipments: 3,
            allocations: 3,
            auditLogs: 1,
        },
    })
    summary!: {
        seeded: boolean;
        hubs: number;
        trucks: number;
        shipments: number;
        allocations: number;
        auditLogs: number;
    };

    @ApiProperty({ example: '2026-12-21T13:50:00.000Z' })
    timestamp!: string;
}
