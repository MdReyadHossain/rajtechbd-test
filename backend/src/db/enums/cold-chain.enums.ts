export enum TempZone {
    FROZEN_MINUS_20 = 'FROZEN_MINUS_20',
    CHILLED_2_TO_8 = 'CHILLED_2_TO_8',
}

export enum TruckStatus {
    ACTIVE = 'ACTIVE',
    COOLING_FAILURE = 'COOLING_FAILURE',
    RESCUE_IN_PROGRESS = 'RESCUE_IN_PROGRESS',
    OFFLINE = 'OFFLINE',
}

export enum ShipmentStatus {
    CONFIRMED = 'CONFIRMED',
    IN_RESCUE = 'IN_RESCUE',
    RESCUED = 'RESCUED',
    CANCELLED = 'CANCELLED',
}

export enum IncidentStatus {
    OPEN = 'OPEN',
    RESCUE_DISPATCHED = 'RESCUE_DISPATCHED',
    RESOLVED = 'RESOLVED',
}

export enum RescuePlanStatus {
    PROPOSED = 'PROPOSED',
    APPROVED = 'APPROVED',
    SUPERSEDED = 'SUPERSEDED',
    FAILED = 'FAILED',
}

export enum IdempotencyStatus {
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
}
