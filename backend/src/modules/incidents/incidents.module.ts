import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { IdempotencyModule } from '../bookings/idempotency/idempotency.module';
import { IncidentsController } from './incidents.controller';
import { IncidentsRepository } from './incidents.repository';
import { IncidentsService } from './incidents.service';
import { IotAlertsController } from './iot-alerts.controller';
import { RescuePlansModule } from './rescue-plans/rescue-plans.module';

@Module({
    imports: [DbModule, AuditModule, IdempotencyModule, RescuePlansModule],
    controllers: [IotAlertsController, IncidentsController],
    providers: [IncidentsRepository, IncidentsService],
    exports: [IncidentsService, IncidentsRepository],
})
export class IncidentsModule {}
