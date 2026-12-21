import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CoolingIncident } from '../../db/entities/cooling-incident.entity';
import { ApproveIncidentDto } from './DTOs/approve-incident.dto';
import { ApproveIncidentResponseBody, IncidentsService } from './incidents.service';

@ApiTags('incidents')
@Controller('api/incidents')
export class IncidentsController {
    constructor(private readonly incidentsService: IncidentsService) {}

    @Get()
    @ApiOperation({
        summary: 'List cooling incidents with ranked local AI rescue plans and deterministic safety checks',
    })
    async listIncidents(): Promise<CoolingIncident[]> {
        return this.incidentsService.listIncidents();
    }

    @Post(':id/approve')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Approve or override a rescue plan with optimistic concurrency control',
    })
    @ApiResponse({ status: 200, description: 'Rescue plan approved and pallets re-allocated atomically' })
    @ApiResponse({ status: 409, description: 'Optimistic lock conflict (stale version / already dispatched) or Stage 3 capacity failure' })
    async approveIncident(
        @Param('id', new ParseUUIDPipe()) incidentId: string,
        @Body() dto: ApproveIncidentDto,
    ): Promise<ApproveIncidentResponseBody> {
        return this.incidentsService.approveIncident(incidentId, dto);
    }
}
