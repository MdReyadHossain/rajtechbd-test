import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HubResponseDto, TruckResponseDto } from './DTOs/fleet-response.dto';
import { FleetService } from './fleet.service';

@ApiTags('fleet')
@Controller('api')
export class FleetController {
    constructor(private readonly fleetService: FleetService) {}

    @Get('trucks')
    @ApiOperation({ summary: 'List all refrigerated trucks with hubs, capacities, and statuses' })
    @ApiOkResponse({ type: [TruckResponseDto] })
    async getTrucks(): Promise<TruckResponseDto[]> {
        return this.fleetService.getTrucks();
    }

    @Get('hubs')
    @ApiOperation({ summary: 'List all regional cold-chain hubs' })
    @ApiOkResponse({ type: [HubResponseDto] })
    async getHubs(): Promise<HubResponseDto[]> {
        return this.fleetService.getHubs();
    }
}
