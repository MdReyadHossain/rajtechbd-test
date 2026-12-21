import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';

export class ApproveIncidentDto {
    @ApiProperty({
        description: 'UUID of the proposed rescue plan to approve',
        example: '22222222-2222-4222-8222-222222222222',
    })
    @IsUUID()
    rescuePlanId!: string;

    @ApiProperty({
        description: 'Expected optimistic concurrency version of the cooling incident',
        example: 1,
        minimum: 1,
    })
    @IsInt()
    @Min(1)
    expectedVersion!: number;

    @ApiProperty({
        description: 'Operations dispatcher name approving or overriding the rescue plan',
        example: 'Dispatcher_Alpha',
    })
    @IsString()
    @MinLength(2)
    @MaxLength(80)
    dispatcherName!: string;
}
