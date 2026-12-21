import { Injectable, Optional } from '@nestjs/common';
import { SeedService, SeedSummary } from '../../db/seed.service';
import { EventsService } from '../events/events.service';

@Injectable()
export class SimulatorService {
    constructor(
        private readonly seedService: SeedService,
        @Optional() private readonly eventsService?: EventsService,
    ) {}

    async resetDatabase(): Promise<SeedSummary> {
        const summary = await this.seedService.resetAndSeed();
        this.eventsService?.emit('SYSTEM_RESET', { ...summary });
        this.eventsService?.emit('CAPACITY_UPDATED', { reason: 'SYSTEM_RESET' });
        this.eventsService?.emit('AUDIT_LOG_CREATED', { eventType: 'SYSTEM_RESET' });
        return summary;
    }
}
