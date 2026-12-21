import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

@ApiTags('health')
@Controller('api/health')
export class HealthController {
    constructor(private readonly dataSource: DataSource) {}

    @Get()
    @ApiOperation({ summary: 'Check API and PostgreSQL connectivity' })
    async check() {
        await this.dataSource.query('SELECT 1');
        return {
            status: 'ok',
            service: 'coldchain-backend',
            database: 'connected',
            timestamp: new Date().toISOString(),
        };
    }
}
