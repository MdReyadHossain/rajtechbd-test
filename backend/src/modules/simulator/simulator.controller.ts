import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SimulatorService } from './simulator.service';
import { ResetResponseDto } from './DTOs/reset-response.dto';

@ApiTags('admin')
@Controller('api/admin')
export class SimulatorController {
    constructor(private readonly simulatorService: SimulatorService) {}

    @Post('reset')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Reset database to clean pre-seeded cold-chain dataset',
    })
    @ApiOkResponse({ type: ResetResponseDto })
    async reset(): Promise<ResetResponseDto> {
        const summary = await this.simulatorService.resetDatabase();
        return {
            status: true,
            message: 'Database cleanly reset and re-seeded.',
            summary,
            timestamp: new Date().toISOString(),
        };
    }
}
