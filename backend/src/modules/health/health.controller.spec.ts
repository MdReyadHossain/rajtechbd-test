import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { HealthController } from './health.controller';
import { AppModule } from '../../app.module';

describe('HealthController', () => {
    let controller: HealthController;
    const mockDataSource = {
        query: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };

    beforeEach(async () => {
        jest.clearAllMocks();
        const module: TestingModule = await Test.createTestingModule({
            controllers: [HealthController],
            providers: [
                {
                    provide: DataSource,
                    useValue: mockDataSource,
                },
            ],
        }).compile();

        controller = module.get<HealthController>(HealthController);
    });

    it('returns ok status and verifies database connectivity', async () => {
        const result = await controller.check();

        expect(mockDataSource.query).toHaveBeenCalledWith('SELECT 1');
        expect(result.status).toBe('ok');
        expect(result.service).toBe('coldchain-backend');
        expect(result.database).toBe('connected');
        expect(typeof result.timestamp).toBe('string');
    });
});

describe('AppModule architecture verification', () => {
    it('registers zero global authentication guards or Cloudinary providers', () => {
        const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AppModule) ?? [];
        const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule) ?? [];

        expect(providers).toHaveLength(0);
        const importNames = imports.map((imp: unknown) =>
            typeof imp === 'function' ? imp.name : String(imp),
        );
        expect(importNames).not.toContain('AuthModule');
        expect(importNames).not.toContain('CloudinaryModule');
        expect(importNames).not.toContain('UsersModule');
        expect(importNames).toContain('DbModule');
        expect(importNames).toContain('HealthModule');
        expect(importNames).toContain('SimulatorModule');
    });
});
