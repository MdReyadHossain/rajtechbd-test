import { Hub } from '../../db/entities/hub.entity';
import { Truck } from '../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../db/enums/cold-chain.enums';
import { FleetController } from './fleet.controller';
import { FleetRepository } from './fleet.repository';
import { FleetService } from './fleet.service';

describe('FleetService & FleetController', () => {
    const hubDhk: Hub = {
        id: 'hub-1',
        code: 'HUB-DHK',
        name: 'Dhaka Hub',
        lat: 23.8103,
        lng: 90.4125,
    };

    const hubCtg: Hub = {
        id: 'hub-2',
        code: 'HUB-CTG',
        name: 'Chattogram Hub',
        lat: 22.3569,
        lng: 91.7832,
    };

    it('computes bookedPallets, utilizationPct, and filters only active allocations', async () => {
        const mockRepo = {
            findAllHubs: jest.fn().mockResolvedValue([hubDhk, hubCtg]),
            findAllTrucks: jest.fn().mockResolvedValue([
                {
                    id: 'trk-1',
                    code: 'TRK-FRZ-01',
                    tempZone: TempZone.FROZEN_MINUS_20,
                    currentTempC: -20.1,
                    totalCapacity: 14,
                    availablePallets: 8,
                    status: TruckStatus.ACTIVE,
                    originHub: hubDhk,
                    destinationHub: hubCtg,
                    currentLat: 23.4,
                    currentLng: 91.1,
                    updatedAt: new Date('2026-12-22T12:00:00Z'),
                    allocations: [
                        {
                            id: 'alloc-active',
                            shipmentId: 'shp-1',
                            pallets: 6,
                            isActive: true,
                            shipment: {
                                referenceCode: 'SHP-1001',
                                cargoType: 'Biologics',
                                spoilageWindowMinutes: 45,
                            },
                        },
                        {
                            id: 'alloc-inactive',
                            shipmentId: 'shp-0',
                            pallets: 4,
                            isActive: false,
                            shipment: {
                                referenceCode: 'SHP-0999',
                                cargoType: 'Old Lot',
                                spoilageWindowMinutes: 60,
                            },
                        },
                    ],
                } as unknown as Truck,
                {
                    id: 'trk-2',
                    code: 'TRK-CHL-01',
                    tempZone: TempZone.CHILLED_2_TO_8,
                    currentTempC: 4.2,
                    totalCapacity: 0,
                    availablePallets: 0,
                    status: TruckStatus.OFFLINE,
                    originHub: null,
                    destinationHub: null,
                    currentLat: 23.5,
                    currentLng: 90.8,
                    updatedAt: new Date('2026-12-22T12:00:00Z'),
                    allocations: undefined,
                } as unknown as Truck,
            ]),
        } as unknown as FleetRepository;

        const service = new FleetService(mockRepo);
        const controller = new FleetController(service);

        const hubs = await controller.getHubs();
        expect(hubs).toHaveLength(2);
        expect(hubs[0].code).toBe('HUB-DHK');

        const trucks = await controller.getTrucks();
        expect(trucks).toHaveLength(2);
        expect(trucks[0].bookedPallets).toBe(6);
        expect(trucks[0].utilizationPct).toBe(43);
        expect(trucks[0].activeAllocations).toHaveLength(1);
        expect(trucks[0].activeAllocations[0].referenceCode).toBe('SHP-1001');

        expect(trucks[1].utilizationPct).toBe(0);
        expect(trucks[1].originHub).toBeNull();
        expect(trucks[1].activeAllocations).toEqual([]);
    });
});
