export type TempZone = 'FROZEN_MINUS_20' | 'CHILLED_2_TO_8';

export type TruckStatus =
    | 'ACTIVE'
    | 'COOLING_FAILURE'
    | 'RESCUE_IN_PROGRESS'
    | 'OFFLINE';

export type IncidentStatus = 'OPEN' | 'RESCUE_DISPATCHED' | 'RESOLVED';

export type RescuePlanStatus = 'PROPOSED' | 'APPROVED' | 'SUPERSEDED' | 'FAILED';

export interface Hub {
    id: string;
    code: string;
    name: string;
    lat: number;
    lng: number;
}

export interface ActiveAllocationSummary {
    id: string;
    shipmentId: string;
    referenceCode: string;
    cargoType: string;
    pallets: number;
    spoilageWindowMinutes: number;
}

export interface Truck {
    id: string;
    code: string;
    tempZone: TempZone;
    currentTempC: number;
    totalCapacity: number;
    availablePallets: number;
    bookedPallets: number;
    utilizationPct: number;
    status: TruckStatus;
    originHub: Hub | null;
    destinationHub: Hub | null;
    currentLat: number;
    currentLng: number;
    updatedAt: string;
    activeAllocations: ActiveAllocationSummary[];
}

export interface RescuePlanAllocationItem {
    truckId: string;
    truckCode: string;
    pallets: number;
    etaMinutes: number;
}

export interface DeterministicChecksSummary {
    tempMatch: boolean;
    capacityVerified: boolean;
    withinSpoilageWindow: boolean;
}

export interface RescuePlan {
    id: string;
    incidentId: string;
    rank: number;
    aiScore: number;
    etaMinutes: number;
    allocationsJson: RescuePlanAllocationItem[];
    deterministicChecksJson: DeterministicChecksSummary;
    rationale: string;
    status: RescuePlanStatus;
    createdAt: string;
}

export interface CoolingIncident {
    id: string;
    truckId: string;
    truck?: Truck;
    reportedTempC: number;
    remainingSpoilageMinutes: number;
    distressedPallets: number;
    status: IncidentStatus;
    approvedPlanId: string | null;
    approvedBy: string | null;
    version: number;
    createdAt: string;
    updatedAt: string;
    rescuePlans: RescuePlan[];
}

export interface AuditLog {
    id: string;
    eventType: string;
    actor: string;
    entityType: string;
    entityId: string;
    version: number | null;
    details: Record<string, unknown>;
    createdAt: string;
}

export interface BookingLegInput {
    truckId: string;
    pallets: number;
}

export interface CreateBookingPayload {
    cargoType: string;
    tempZone: TempZone;
    legs: BookingLegInput[];
    spoilageWindowMinutes?: number;
    actor?: string;
}

export interface BookingResponseBody {
    status: boolean;
    code: number;
    message: string;
    rolledBack?: boolean;
    reasonCode?: string;
    shipment?: {
        id: string;
        referenceCode: string;
        cargoType: string;
        tempZone: string;
        totalPallets: number;
        spoilageWindowMinutes: number;
        status: string;
        allocations: Array<{
            id: string;
            truckId: string;
            truckCode: string;
            pallets: number;
            remainingAvailablePallets: number;
        }>;
    };
    details?: Record<string, unknown>;
}

export interface ApiCallResult<T> {
    status: number;
    data: T;
    isIdempotentReplay: boolean;
}

export interface IotAlertResponseBody {
    status: boolean;
    code: number;
    deduplicated: boolean;
    message: string;
    incident?: CoolingIncident;
    triageSummary?: {
        eligibleCandidateCount: number;
        generatedPlansCount: number;
        rejectedCandidatesCount: number;
    };
}

export interface ApproveIncidentResponseBody {
    status: boolean;
    code: number;
    message: string;
    previousVersion?: number;
    newVersion?: number;
    dispatcherName?: string;
    reasonCode?: string;
    currentVersion?: number;
    currentStatus?: string;
    approvedBy?: string | null;
    approvedPlanId?: string | null;
    incident?: CoolingIncident;
    approvedPlan?: RescuePlan;
}

export interface ToastItem {
    id: string;
    variant: 'success' | 'warning' | 'error' | 'info';
    title: string;
    message: string;
    badge?: string;
}

export interface FlashSurgeSummary {
    totalFired: number;
    confirmed: number;
    atomicRollbacks: number;
    oversold: number;
    deadlocks: number;
}

export interface RetryStormSummary {
    totalFired: number;
    executedOnce: number;
    idempotentReplays: number;
    doubleBooked: number;
    idempotencyKey: string;
}

export interface OverrideRaceSummary {
    winnerDispatcher: string;
    winnerStatus: number;
    versionTransition: string;
    loserDispatcher: string;
    loserStatus: number;
    reasonCode: string;
}
