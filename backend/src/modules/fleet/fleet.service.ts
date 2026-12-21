import { Injectable } from '@nestjs/common';
import { HubResponseDto, TruckResponseDto } from './DTOs/fleet-response.dto';
import { FleetRepository } from './fleet.repository';

@Injectable()
export class FleetService {
    constructor(private readonly fleetRepository: FleetRepository) {}

    async getHubs(): Promise<HubResponseDto[]> {
        const hubs = await this.fleetRepository.findAllHubs();
        return hubs.map((hub) => ({
            id: hub.id,
            code: hub.code,
            name: hub.name,
            lat: hub.lat,
            lng: hub.lng,
        }));
    }

    async getTrucks(): Promise<TruckResponseDto[]> {
        const trucks = await this.fleetRepository.findAllTrucks();

        return trucks.map((truck) => {
            const bookedPallets = truck.totalCapacity - truck.availablePallets;
            const utilizationPct =
                truck.totalCapacity > 0
                    ? Math.round((bookedPallets / truck.totalCapacity) * 100)
                    : 0;

            return {
                id: truck.id,
                code: truck.code,
                tempZone: truck.tempZone,
                currentTempC: truck.currentTempC,
                totalCapacity: truck.totalCapacity,
                availablePallets: truck.availablePallets,
                bookedPallets,
                utilizationPct,
                status: truck.status,
                originHub: truck.originHub
                    ? {
                          id: truck.originHub.id,
                          code: truck.originHub.code,
                          name: truck.originHub.name,
                          lat: truck.originHub.lat,
                          lng: truck.originHub.lng,
                      }
                    : null,
                destinationHub: truck.destinationHub
                    ? {
                          id: truck.destinationHub.id,
                          code: truck.destinationHub.code,
                          name: truck.destinationHub.name,
                          lat: truck.destinationHub.lat,
                          lng: truck.destinationHub.lng,
                      }
                    : null,
                currentLat: truck.currentLat,
                currentLng: truck.currentLng,
                updatedAt: truck.updatedAt,
                activeAllocations: (truck.allocations ?? [])
                    .filter((a) => a.isActive)
                    .map((a) => ({
                        id: a.id,
                        shipmentId: a.shipmentId,
                        referenceCode: a.shipment?.referenceCode ?? '',
                        cargoType: a.shipment?.cargoType ?? '',
                        pallets: a.pallets,
                        spoilageWindowMinutes: a.shipment?.spoilageWindowMinutes ?? 60,
                    })),
            };
        });
    }
}
