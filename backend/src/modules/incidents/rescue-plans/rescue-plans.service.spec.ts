import { Hub } from '../../../db/entities/hub.entity';
import { Truck } from '../../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../../db/enums/cold-chain.enums';
import {
    calculateHaversineKm,
    estimateRescueEtaMinutes,
    RescuePlansService,
} from './rescue-plans.service';

describe('RescuePlansService (Stage 1 Deterministic Filter + Stage 2 Local AI Scorer)', () => {
    let service: RescuePlansService;

    const hubDhk: Hub = { id: 'hub-dhk', code: 'HUB-DHK', name: 'Dhaka', lat: 23.8103, lng: 90.4125 };
    const hubCtg: Hub = { id: 'hub-ctg', code: 'HUB-CTG', name: 'Chattogram', lat: 22.3569, lng: 91.7832 };
    const hubSyl: Hub = { id: 'hub-syl', code: 'HUB-SYL', name: 'Sylhet', lat: 24.8949, lng: 91.8687 };

    const makeTruck = (overrides: Partial<Truck>): Truck =>
        ({
            id: 'trk-default',
            code: 'TRK-DEFAULT',
            tempZone: TempZone.FROZEN_MINUS_20,
            currentTempC: -20,
            totalCapacity: 14,
            availablePallets: 10,
            status: TruckStatus.ACTIVE,
            originHubId: hubDhk.id,
            destinationHubId: hubCtg.id,
            originHub: hubDhk,
            destinationHub: hubCtg,
            currentLat: 23.4607,
            currentLng: 91.1809,
            updatedAt: new Date(),
            ...overrides,
        }) as Truck;

    beforeEach(() => {
        service = new RescuePlansService();
    });

    it('Stage 1 hard-rejects incompatible tempZone, non-ACTIVE trucks, zero capacity, and ETA >= spoilage window', () => {
        const distressed = makeTruck({
            id: 'trk-distressed',
            code: 'TRK-FRZ-01',
            status: TruckStatus.COOLING_FAILURE,
            availablePallets: 8,
        });

        const incompatibleTemp = makeTruck({
            id: 'trk-chilled',
            code: 'TRK-CHL-01',
            tempZone: TempZone.CHILLED_2_TO_8,
            currentLat: 23.47,
            currentLng: 91.18,
        });

        const offlineTruck = makeTruck({
            id: 'trk-offline',
            code: 'TRK-FRZ-OFF',
            status: TruckStatus.OFFLINE,
            currentLat: 23.47,
            currentLng: 91.18,
        });

        const fullTruck = makeTruck({
            id: 'trk-full',
            code: 'TRK-FRZ-FULL',
            availablePallets: 0,
            currentLat: 23.47,
            currentLng: 91.18,
        });

        const tooFarTruck = makeTruck({
            id: 'trk-far',
            code: 'TRK-FRZ-FAR',
            currentLat: 24.8949,
            currentLng: 91.8687, // ~174 km away -> ETA >> 45 min
        });

        const validNearby = makeTruck({
            id: 'trk-valid',
            code: 'TRK-FRZ-02',
            currentLat: 23.53,
            currentLng: 90.98, // ~22 km -> ~27m ETA < 45m
            availablePallets: 12,
        });

        const result = service.generatePlans({
            distressedTruck: distressed,
            distressedPallets: 6,
            remainingSpoilageMinutes: 45,
            candidateTrucks: [
                distressed,
                incompatibleTemp,
                offlineTruck,
                fullTruck,
                tooFarTruck,
                validNearby,
            ],
        });

        expect(result.eligibleCandidateCount).toBe(1);
        expect(result.rejectedCandidates).toHaveLength(4);
        expect(result.plans).toHaveLength(1);
        expect(result.plans[0].allocationsJson[0].truckCode).toBe('TRK-FRZ-02');
        expect(result.plans[0].deterministicChecksJson).toEqual({
            tempMatch: true,
            capacityVerified: true,
            withinSpoilageWindow: true,
        });
    });

    it('Stage 2 scores faster, hub-aligned single-truck rescue higher and explains ranking in rationale', () => {
        const distressed = makeTruck({
            id: 'trk-distressed',
            code: 'TRK-FRZ-01',
            destinationHubId: hubCtg.id,
            destinationHub: hubCtg,
        });

        const fastAligned = makeTruck({
            id: 'trk-fast',
            code: 'TRK-FRZ-FAST',
            currentLat: 23.44,
            currentLng: 91.2, // ~3 km -> ~8m ETA
            availablePallets: 8,
            destinationHubId: hubCtg.id,
            destinationHub: hubCtg,
        });

        const slowerOtherHub = makeTruck({
            id: 'trk-slow',
            code: 'TRK-FRZ-SLOW',
            currentLat: 23.75,
            currentLng: 91.05, // ~35 km -> ~40m ETA
            availablePallets: 12,
            destinationHubId: hubSyl.id,
            destinationHub: hubSyl,
        });

        const result = service.generatePlans({
            distressedTruck: distressed,
            distressedPallets: 6,
            remainingSpoilageMinutes: 45,
            candidateTrucks: [slowerOtherHub, fastAligned],
        });

        expect(result.plans).toHaveLength(2);
        expect(result.plans[0].rank).toBe(1);
        expect(result.plans[0].allocationsJson[0].truckCode).toBe('TRK-FRZ-FAST');
        expect(result.plans[0].aiScore).toBeGreaterThan(result.plans[1].aiScore);
        expect(result.plans[0].rationale).toContain('TRK-FRZ-FAST');
        expect(result.plans[0].rationale).toContain('Outranks TRK-FRZ-SLOW');
    });

    it('generates a valid 2-truck split rescue plan when no single truck has enough spare pallets', () => {
        const distressed = makeTruck({ id: 'trk-distressed', code: 'TRK-FRZ-01' });

        const truckA = makeTruck({
            id: 'trk-a',
            code: 'TRK-FRZ-A',
            availablePallets: 4,
            currentLat: 23.45,
            currentLng: 91.19,
        });

        const truckB = makeTruck({
            id: 'trk-b',
            code: 'TRK-FRZ-B',
            availablePallets: 4,
            currentLat: 23.5,
            currentLng: 91.15,
        });

        const result = service.generatePlans({
            distressedTruck: distressed,
            distressedPallets: 6,
            remainingSpoilageMinutes: 45,
            candidateTrucks: [truckA, truckB],
        });

        expect(result.plans).toHaveLength(1);
        expect(result.plans[0].allocationsJson).toHaveLength(2);
        const totalAllocated = result.plans[0].allocationsJson.reduce(
            (sum, leg) => sum + leg.pallets,
            0,
        );
        expect(totalAllocated).toBe(6);
        expect(result.plans[0].rationale).toContain('2-truck split transfer');
    });

    it('returns empty plans when total eligible capacity is below distressed pallets', () => {
        const distressed = makeTruck({ id: 'trk-distressed', code: 'TRK-FRZ-01' });
        const smallTruck = makeTruck({
            id: 'trk-small',
            code: 'TRK-FRZ-SMALL',
            availablePallets: 3,
            currentLat: 23.46,
            currentLng: 91.18,
        });

        const result = service.generatePlans({
            distressedTruck: distressed,
            distressedPallets: 6,
            remainingSpoilageMinutes: 45,
            candidateTrucks: [smallTruck],
        });

        expect(result.plans).toHaveLength(0);
    });

    it('computes realistic Haversine distance and rescue ETA', () => {
        const km = calculateHaversineKm(23.4607, 91.1809, 23.38, 91.28);
        expect(km).toBeGreaterThan(10);
        expect(km).toBeLessThan(18);
        const eta = estimateRescueEtaMinutes(km);
        expect(eta).toBeGreaterThanOrEqual(15);
        expect(eta).toBeLessThanOrEqual(25);
    });
});
