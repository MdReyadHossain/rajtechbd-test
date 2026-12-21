import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { BookingsController } from './bookings.controller';
import { BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { IdempotencyModule } from './idempotency/idempotency.module';

@Module({
    imports: [DbModule, AuditModule, IdempotencyModule],
    controllers: [BookingsController],
    providers: [BookingsRepository, BookingsService],
    exports: [BookingsService, BookingsRepository],
})
export class BookingsModule {}
