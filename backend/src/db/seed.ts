import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { SeedService } from './seed.service';

async function runSeed(): Promise<void> {
    await AppDataSource.initialize();
    try {
        const seedService = new SeedService(AppDataSource);
        const summary = await seedService.seedIfEmpty();
        console.log('[Seed] Completed:', JSON.stringify(summary));
    } finally {
        await AppDataSource.destroy();
    }
}

runSeed().catch((error: unknown) => {
    console.error('[Seed] Failed:', error);
    process.exit(1);
});
