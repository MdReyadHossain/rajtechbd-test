import { Body, Controller, Headers, Post, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { IotAlertDto } from './DTOs/iot-alert.dto';
import { IncidentsService, IotAlertResponseBody } from './incidents.service';

@ApiTags('iot-alerts')
@Controller('api/iot/alerts')
export class IotAlertsController {
    constructor(private readonly incidentsService: IncidentsService) {}

    @Post()
    @ApiOperation({
        summary: 'Ingest inbound IoT cooling-failure alert webhook (idempotent & deduplicated)',
    })
    @ApiHeader({
        name: 'Idempotency-Key',
        description: 'Unique idempotency key for deduplicating IoT webhook retries',
        required: true,
    })
    @ApiResponse({ status: 201, description: 'Incident opened and local AI rescue plans generated' })
    @ApiResponse({ status: 200, description: 'Active open incident deduplicated (telemetry refreshed)' })
    async ingestAlert(
        @Headers('idempotency-key') headerKey: string | undefined,
        @Body() dto: IotAlertDto,
        @Res({ passthrough: true }) res: Response,
    ): Promise<IotAlertResponseBody> {
        const effectiveKey = headerKey?.trim() || dto.idempotencyKey?.trim() || '';
        const result = await this.incidentsService.ingestIotAlert(effectiveKey, dto);

        if (result.replayed) {
            res.setHeader('X-Idempotent-Replay', 'true');
        }
        res.status(result.statusCode);
        return result.body;
    }
}
