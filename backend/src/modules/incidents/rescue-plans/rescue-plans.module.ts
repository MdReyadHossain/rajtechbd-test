import { Module } from '@nestjs/common';
import { DbModule } from '../../../db/db.module';
import { RESCUE_PLANNER_TOKEN } from './rescue-planner.interface';
import { RescuePlansRepository } from './rescue-plans.repository';
import { RescuePlansService } from './rescue-plans.service';

@Module({
    imports: [DbModule],
    providers: [
        RescuePlansRepository,
        RescuePlansService,
        {
            provide: RESCUE_PLANNER_TOKEN,
            useExisting: RescuePlansService,
        },
    ],
    exports: [RescuePlansRepository, RescuePlansService, RESCUE_PLANNER_TOKEN],
})
export class RescuePlansModule {}
