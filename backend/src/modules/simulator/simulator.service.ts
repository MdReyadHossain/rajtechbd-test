import { Injectable } from '@nestjs/common';
import { SeedService, SeedSummary } from '../../db/seed.service';

@Injectable()
export class SimulatorService {
    constructor(private readonly seedService: SeedService) {}

    async resetDatabase(): Promise<SeedSummary> {
        return this.seedService.resetAndSeed();
    }
}
