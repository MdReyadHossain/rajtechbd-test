import { Module } from '@nestjs/common';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { IdempotencyRepository } from './idempotency.repository';
import { IdempotencyService } from './idempotency.service';

@Module({
    imports: [DbModule, AuditModule],
    providers: [IdempotencyRepository, IdempotencyService],
    exports: [IdempotencyService, IdempotencyRepository],
})
export class IdempotencyModule {}
