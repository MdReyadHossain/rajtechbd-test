import { Test, TestingModule } from '@nestjs/testing';
import { SimulatorController } from './simulator.controller';
import { SimulatorService } from './simulator.service';

describe('SimulatorController', () => {
    let controller: SimulatorController;
    const mockSummary = {
        seeded: true,
        hubs: 4,
        trucks: 8,
        shipments: 3,
        allocations: 3,
        auditLogs: 1,
    };
    const mockSimulatorService = {
        resetDatabase: jest.fn().mockResolvedValue(mockSummary),
    };

    beforeEach(async () => {
        jest.clearAllMocks();
        const module: TestingModule = await Test.createTestingModule({
            controllers: [SimulatorController],
            providers: [
                {
                    provide: SimulatorService,
                    useValue: mockSimulatorService,
                },
            ],
        }).compile();

        controller = module.get<SimulatorController>(SimulatorController);
    });

    it('POST /api/admin/reset invokes resetDatabase and returns summary', async () => {
        const response = await controller.reset();

        expect(mockSimulatorService.resetDatabase).toHaveBeenCalledTimes(1);
        expect(response.status).toBe(true);
        expect(response.summary).toEqual(mockSummary);
        expect(typeof response.timestamp).toBe('string');
    });
});
