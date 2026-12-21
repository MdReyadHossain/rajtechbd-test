import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db.module';
import { FleetController } from './fleet.controller';
import { FleetRepository } from './fleet.repository';
import { FleetService } from './fleet.service';

@Module({
    imports: [DbModule],
    controllers: [FleetController],
    providers: [FleetRepository, FleetService],
    exports: [FleetService, FleetRepository],
})
export class FleetModule {}
