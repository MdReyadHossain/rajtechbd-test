import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { Truck } from '../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../db/enums/cold-chain.enums';
import { AuditService } from '../audit/audit.service';
import { EventsService } from '../events/events.service';
import { BookingsRepository } from './bookings.repository';
import { CreateBookingDto } from './DTOs/create-booking.dto';
import {
    IdempotencyExecutionResult,
    IdempotencyService,
} from './idempotency/idempotency.service';

class BookingDomainError extends Error {
    constructor(
        public readonly statusCode: number,
        public readonly reasonCode: string,
        message: string,
        public readonly details: Record<string, unknown>,
    ) {
        super(message);
        this.name = 'BookingDomainError';
    }
}

export interface BookingResponseBody extends Record<string, unknown> {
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

@Injectable()
export class BookingsService {
    constructor(
        private readonly dataSource: DataSource,
        private readonly bookingsRepository: BookingsRepository,
        private readonly idempotencyService: IdempotencyService,
        private readonly auditService: AuditService,
        @Optional() private readonly eventsService?: EventsService,
    ) {}

    async createBooking(
        idempotencyKey: string,
        dto: CreateBookingDto,
    ): Promise<IdempotencyExecutionResult<BookingResponseBody>> {
        const actor = dto.actor?.trim() || 'ERP-API';

        return this.idempotencyService.execute<BookingResponseBody>({
            key: idempotencyKey,
            endpoint: 'POST /api/bookings',
            actor,
            handler: async ({ markCompletedInTx }) => {
                // Aggregate duplicate truckIds inside the same booking request and sort deterministically
                const palletsByTruckId = new Map<string, number>();
                for (const leg of dto.legs) {
                    palletsByTruckId.set(
                        leg.truckId,
                        (palletsByTruckId.get(leg.truckId) ?? 0) + leg.pallets,
                    );
                }

                const sortedTruckIds = [...palletsByTruckId.keys()].sort((a, b) =>
                    a.localeCompare(b),
                );
                const isSplitShipment = sortedTruckIds.length > 1 || dto.legs.length > 1;
                const totalPallets = [...palletsByTruckId.values()].reduce(
                    (sum, count) => sum + count,
                    0,
                );
                const referenceCode =
                    dto.referenceCode?.trim() ||
                    `SHP-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;

                try {
                    const responseBody = await this.dataSource.transaction(async (manager) => {
                        const lockedTrucks =
                            await this.bookingsRepository.lockTrucksInDeterministicOrder(
                                manager,
                                sortedTruckIds,
                            );
                        const trucksById = new Map<string, Truck>(
                            lockedTrucks.map((t) => [t.id, t]),
                        );

                        // Validate ALL legs before deducting a single pallet
                        for (const truckId of sortedTruckIds) {
                            const requestedPallets = palletsByTruckId.get(truckId)!;
                            const truck = trucksById.get(truckId);

                            if (!truck) {
                                throw new BookingDomainError(
                                    HttpStatus.UNPROCESSABLE_ENTITY,
                                    'TRUCK_NOT_FOUND',
                                    `Truck ${truckId} does not exist`,
                                    { truckId, requestedPallets },
                                );
                            }

                            if (truck.status !== TruckStatus.ACTIVE) {
                                const statusLabel =
                                    truck.status === TruckStatus.COOLING_FAILURE
                                        ? 'Cooling Failure'
                                        : truck.status === TruckStatus.RESCUE_IN_PROGRESS
                                          ? 'Rescue in Progress'
                                          : 'Out of Service';
                                throw new BookingDomainError(
                                    HttpStatus.CONFLICT,
                                    'TRUCK_NOT_ACTIVE',
                                    `Truck ${truck.code} is not active (current status: ${statusLabel})`,
                                    {
                                        truckId: truck.id,
                                        truckCode: truck.code,
                                        truckStatus: truck.status,
                                        requestedPallets,
                                    },
                                );
                            }

                            if (truck.tempZone !== dto.tempZone) {
                                const reqZoneLabel =
                                    dto.tempZone === TempZone.FROZEN_MINUS_20
                                        ? '-20°C Frozen'
                                        : '2–8°C Chilled';
                                const trkZoneLabel =
                                    truck.tempZone === TempZone.FROZEN_MINUS_20
                                        ? '-20°C Frozen'
                                        : '2–8°C Chilled';
                                throw new BookingDomainError(
                                    HttpStatus.UNPROCESSABLE_ENTITY,
                                    'TEMP_ZONE_MISMATCH',
                                    `Temperature zone mismatch on ${truck.code}: required ${reqZoneLabel}, truck is ${trkZoneLabel}`,
                                    {
                                        truckId: truck.id,
                                        truckCode: truck.code,
                                        requiredTempZone: dto.tempZone,
                                        truckTempZone: truck.tempZone,
                                        requestedPallets,
                                    },
                                );
                            }

                            if (truck.availablePallets < requestedPallets) {
                                throw new BookingDomainError(
                                    HttpStatus.CONFLICT,
                                    'INSUFFICIENT_CAPACITY',
                                    `Insufficient capacity on ${truck.code}: requested ${requestedPallets}, available ${truck.availablePallets}`,
                                    {
                                        truckId: truck.id,
                                        truckCode: truck.code,
                                        requestedPallets,
                                        availablePallets: truck.availablePallets,
                                    },
                                );
                            }
                        }

                        // All legs passed — deduct capacity across all locked trucks atomically
                        const trucksToUpdate: Truck[] = [];
                        for (const truckId of sortedTruckIds) {
                            const truck = trucksById.get(truckId)!;
                            truck.availablePallets -= palletsByTruckId.get(truckId)!;
                            trucksToUpdate.push(truck);
                        }
                        await this.bookingsRepository.saveTrucks(manager, trucksToUpdate);

                        const shipment = await this.bookingsRepository.createShipment(manager, {
                            referenceCode,
                            cargoType: dto.cargoType,
                            tempZone: dto.tempZone,
                            totalPallets,
                            spoilageWindowMinutes: dto.spoilageWindowMinutes ?? 60,
                        });

                        const normalizedLegs = sortedTruckIds.map((truckId) => ({
                            truckId,
                            pallets: palletsByTruckId.get(truckId)!,
                        }));
                        const allocations = await this.bookingsRepository.createAllocations(
                            manager,
                            shipment.id,
                            normalizedLegs,
                        );

                        const responsePayload: BookingResponseBody = {
                            status: true,
                            code: HttpStatus.CREATED,
                            message: isSplitShipment
                                ? 'Split-shipment booking confirmed atomically'
                                : 'Shipment booking confirmed',
                            shipment: {
                                id: shipment.id,
                                referenceCode: shipment.referenceCode,
                                cargoType: shipment.cargoType,
                                tempZone: shipment.tempZone,
                                totalPallets: shipment.totalPallets,
                                spoilageWindowMinutes: shipment.spoilageWindowMinutes,
                                status: shipment.status,
                                allocations: allocations.map((alloc) => {
                                    const truck = trucksById.get(alloc.truckId)!;
                                    return {
                                        id: alloc.id,
                                        truckId: alloc.truckId,
                                        truckCode: truck.code,
                                        pallets: alloc.pallets,
                                        remainingAvailablePallets: truck.availablePallets,
                                    };
                                }),
                            },
                        };

                        await this.auditService.logInTransaction(manager, {
                            eventType: 'BOOKING_CONFIRMED',
                            actor,
                            entityType: 'SHIPMENT',
                            entityId: shipment.id,
                            version: 1,
                            details: {
                                referenceCode: shipment.referenceCode,
                                cargoType: shipment.cargoType,
                                tempZone: shipment.tempZone,
                                totalPallets: shipment.totalPallets,
                                splitShipment: isSplitShipment,
                                legs: responsePayload.shipment!.allocations,
                                idempotencyKey,
                            },
                        });

                        await markCompletedInTx(manager, HttpStatus.CREATED, responsePayload);

                        return responsePayload;
                    });

                    this.eventsService?.emit('BOOKING_CONFIRMED', {
                        shipmentId: responseBody.shipment?.id,
                        referenceCode: responseBody.shipment?.referenceCode,
                        totalPallets: responseBody.shipment?.totalPallets,
                    });
                    this.eventsService?.emit('CAPACITY_UPDATED', {
                        reason: 'BOOKING_CONFIRMED',
                        shipmentId: responseBody.shipment?.id,
                    });
                    this.eventsService?.emit('AUDIT_LOG_CREATED', {
                        eventType: 'BOOKING_CONFIRMED',
                        actor,
                        entityId: responseBody.shipment?.id,
                    });

                    return {
                        statusCode: HttpStatus.CREATED,
                        body: responseBody,
                        completedInTx: true,
                    };
                } catch (error) {
                    const pgCode =
                        typeof error === 'object' && error !== null && 'code' in error
                            ? String((error as { code?: unknown }).code)
                            : '';

                    const domainError =
                        error instanceof BookingDomainError
                            ? error
                            : pgCode === '23505'
                              ? new BookingDomainError(
                                    HttpStatus.CONFLICT,
                                    'DUPLICATE_REFERENCE_CODE',
                                    `Shipment reference ${referenceCode} already exists`,
                                    { referenceCode },
                                )
                              : null;

                    if (domainError) {
                        const eventType = isSplitShipment
                            ? 'SPLIT_ROLLBACK'
                            : 'BOOKING_REJECTED';

                        await this.auditService.logIndependent({
                            eventType,
                            actor,
                            entityType: 'SHIPMENT',
                            entityId: referenceCode,
                            details: {
                                reasonCode: domainError.reasonCode,
                                reason: domainError.message,
                                rolledBack: true,
                                splitShipment: isSplitShipment,
                                requestedLegs: dto.legs,
                                idempotencyKey,
                                ...domainError.details,
                            },
                        });

                        const failureBody: BookingResponseBody = {
                            status: false,
                            code: domainError.statusCode,
                            message: domainError.message,
                            rolledBack: true,
                            reasonCode: domainError.reasonCode,
                            details: domainError.details,
                        };

                        return {
                            statusCode: domainError.statusCode,
                            body: failureBody,
                            completedInTx: false,
                        };
                    }

                    throw error;
                }
            },
        });
    }
}
