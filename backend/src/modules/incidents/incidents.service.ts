import {
    ConflictException,
    HttpStatus,
    Inject,
    Injectable,
    NotFoundException,
    Optional,
    UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CoolingIncident } from '../../db/entities/cooling-incident.entity';
import { RescuePlan } from '../../db/entities/rescue-plan.entity';
import { Shipment } from '../../db/entities/shipment.entity';
import { ShipmentAllocation } from '../../db/entities/shipment-allocation.entity';
import { Truck } from '../../db/entities/truck.entity';
import {
    IncidentStatus,
    ShipmentStatus,
    TruckStatus,
} from '../../db/enums/cold-chain.enums';
import { AuditService } from '../audit/audit.service';
import {
    IdempotencyExecutionResult,
    IdempotencyService,
} from '../bookings/idempotency/idempotency.service';
import { EventsService } from '../events/events.service';
import { ApproveIncidentDto } from './DTOs/approve-incident.dto';
import { IotAlertDto } from './DTOs/iot-alert.dto';
import { IncidentsRepository } from './incidents.repository';
import {
    IRescuePlanner,
    RESCUE_PLANNER_TOKEN,
} from './rescue-plans/rescue-planner.interface';
import { RescuePlansRepository } from './rescue-plans/rescue-plans.repository';

class OptimisticLockConflictError extends Error {
    constructor() {
        super('Optimistic lock conflict');
        this.name = 'OptimisticLockConflictError';
    }
}

class Stage3CommitGuardError extends Error {
    constructor(
        public readonly reasonCode: string,
        message: string,
        public readonly details: Record<string, unknown>,
    ) {
        super(message);
        this.name = 'Stage3CommitGuardError';
    }
}

export interface IotAlertResponseBody extends Record<string, unknown> {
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
    previousVersion: number;
    newVersion: number;
    dispatcherName: string;
    incident: CoolingIncident;
    approvedPlan: RescuePlan;
}

@Injectable()
export class IncidentsService {
    constructor(
        private readonly dataSource: DataSource,
        private readonly incidentsRepository: IncidentsRepository,
        private readonly rescuePlansRepository: RescuePlansRepository,
        @Inject(RESCUE_PLANNER_TOKEN)
        private readonly rescuePlanner: IRescuePlanner,
        private readonly idempotencyService: IdempotencyService,
        private readonly auditService: AuditService,
        @Optional() private readonly eventsService?: EventsService,
    ) {}

    async ingestIotAlert(
        idempotencyKey: string,
        dto: IotAlertDto,
    ): Promise<IdempotencyExecutionResult<IotAlertResponseBody>> {
        const actor = dto.actor?.trim() || 'IOT-SENSOR';

        return this.idempotencyService.execute<IotAlertResponseBody>({
            key: idempotencyKey,
            endpoint: 'POST /api/iot/alerts',
            actor,
            handler: async ({ markCompletedInTx }) => {
                const txResult = await this.dataSource.transaction(async (manager) => {
                    const lockedTruck = await this.incidentsRepository.lockTruckById(
                        manager,
                        dto.truckId,
                    );

                    if (!lockedTruck) {
                        throw new NotFoundException(`Truck ${dto.truckId} not found`);
                    }

                    // Active-incident deduplication: update telemetry instead of spawning a duplicate incident
                    const existingOpen =
                        await this.incidentsRepository.findOpenIncidentForTruck(
                            manager,
                            lockedTruck.id,
                        );

                    if (existingOpen) {
                        lockedTruck.currentTempC = dto.currentTempC;
                        await manager.getRepository(Truck).save(lockedTruck);

                        existingOpen.reportedTempC = dto.currentTempC;
                        existingOpen.updatedAt = new Date();
                        await manager.getRepository(CoolingIncident).save(existingOpen);

                        await this.auditService.logInTransaction(manager, {
                            eventType: 'IOT_ALERT_DEDUPLICATED',
                            actor,
                            entityType: 'INCIDENT',
                            entityId: existingOpen.id,
                            version: existingOpen.version,
                            details: {
                                truckId: lockedTruck.id,
                                truckCode: lockedTruck.code,
                                reportedTempC: dto.currentTempC,
                                idempotencyKey,
                            },
                        });

                        const dedupBody: IotAlertResponseBody = {
                            status: true,
                            code: HttpStatus.OK,
                            deduplicated: true,
                            message: `Active cooling incident already open for ${lockedTruck.code}; telemetry updated`,
                            incident: existingOpen,
                        };

                        await markCompletedInTx(manager, HttpStatus.OK, dedupBody);
                        return {
                            statusCode: HttpStatus.OK,
                            body: dedupBody,
                            isNewIncident: false,
                        };
                    }

                    // New cooling failure incident
                    const truckWithHubs = await this.incidentsRepository.findTruckWithHubs(
                        manager,
                        lockedTruck.id,
                    );
                    const activeAllocations =
                        await this.incidentsRepository.findActiveAllocationsForTruck(
                            manager,
                            lockedTruck.id,
                        );

                    const distressedPallets = activeAllocations.reduce(
                        (sum, alloc) => sum + alloc.pallets,
                        0,
                    );

                    const minShipmentSpoilage = activeAllocations.reduce<number | null>(
                        (min, alloc) => {
                            const windowMinutes = alloc.shipment?.spoilageWindowMinutes;
                            if (typeof windowMinutes !== 'number') return min;
                            return min === null ? windowMinutes : Math.min(min, windowMinutes);
                        },
                        null,
                    );

                    const remainingSpoilageMinutes =
                        dto.remainingSpoilageMinutes ?? minShipmentSpoilage ?? 45;

                    lockedTruck.status = TruckStatus.COOLING_FAILURE;
                    lockedTruck.currentTempC = dto.currentTempC;
                    await manager.getRepository(Truck).save(lockedTruck);

                    const incident = await this.incidentsRepository.createOpenIncident(manager, {
                        truckId: lockedTruck.id,
                        reportedTempC: dto.currentTempC,
                        remainingSpoilageMinutes,
                        distressedPallets,
                    });

                    // Stage 1 (Deterministic Filter) + Stage 2 (Local AI Weighted Scoring)
                    const candidateTrucks =
                        await this.incidentsRepository.findCandidateActiveTrucks(
                            manager,
                            lockedTruck.id,
                        );

                    const planningTruck = truckWithHubs
                        ? { ...truckWithHubs, status: lockedTruck.status, currentTempC: lockedTruck.currentTempC }
                        : lockedTruck;

                    const planningResult = this.rescuePlanner.generatePlans({
                        distressedTruck: planningTruck,
                        distressedPallets,
                        remainingSpoilageMinutes,
                        candidateTrucks,
                    });

                    const savedPlans = await this.rescuePlansRepository.saveProposedPlans(
                        manager,
                        incident.id,
                        planningResult.plans,
                    );

                    incident.truck = planningTruck;
                    incident.rescuePlans = savedPlans;

                    await this.auditService.logInTransaction(manager, {
                        eventType: 'INCIDENT_OPENED',
                        actor,
                        entityType: 'INCIDENT',
                        entityId: incident.id,
                        version: incident.version,
                        details: {
                            truckId: lockedTruck.id,
                            truckCode: lockedTruck.code,
                            reportedTempC: dto.currentTempC,
                            distressedPallets,
                            remainingSpoilageMinutes,
                            generatedPlansCount: savedPlans.length,
                            eligibleCandidateCount: planningResult.eligibleCandidateCount,
                            rejectedCandidates: planningResult.rejectedCandidates,
                            idempotencyKey,
                        },
                    });

                    const createdBody: IotAlertResponseBody = {
                        status: true,
                        code: HttpStatus.CREATED,
                        deduplicated: false,
                        message: `Cooling failure incident opened for ${lockedTruck.code} with ${savedPlans.length} ranked rescue plan(s)`,
                        incident,
                        triageSummary: {
                            eligibleCandidateCount: planningResult.eligibleCandidateCount,
                            generatedPlansCount: savedPlans.length,
                            rejectedCandidatesCount: planningResult.rejectedCandidates.length,
                        },
                    };

                    await markCompletedInTx(manager, HttpStatus.CREATED, createdBody);
                    return {
                        statusCode: HttpStatus.CREATED,
                        body: createdBody,
                        isNewIncident: true,
                    };
                });

                if (txResult.isNewIncident) {
                    this.eventsService?.emit('INCIDENT_CREATED', {
                        incidentId: txResult.body.incident?.id,
                        truckId: dto.truckId,
                        plansCount: txResult.body.triageSummary?.generatedPlansCount ?? 0,
                    });
                    this.eventsService?.emit('CAPACITY_UPDATED', {
                        reason: 'COOLING_FAILURE',
                        truckId: dto.truckId,
                    });
                    this.eventsService?.emit('AUDIT_LOG_CREATED', {
                        eventType: 'INCIDENT_OPENED',
                        entityId: txResult.body.incident?.id,
                    });
                } else {
                    this.eventsService?.emit('AUDIT_LOG_CREATED', {
                        eventType: 'IOT_ALERT_DEDUPLICATED',
                        entityId: txResult.body.incident?.id,
                    });
                }

                return {
                    statusCode: txResult.statusCode,
                    body: txResult.body,
                    completedInTx: true,
                };
            },
        });
    }

    async listIncidents(): Promise<CoolingIncident[]> {
        return this.incidentsRepository.findAllIncidents();
    }

    async approveIncident(
        incidentId: string,
        dto: ApproveIncidentDto,
    ): Promise<ApproveIncidentResponseBody> {
        try {
            const committed = await this.dataSource.transaction(async (manager) => {
                // Step 1: Optimistic concurrency conditional update
                const updatedIncident =
                    await this.incidentsRepository.tryOptimisticApprove(manager, {
                        incidentId,
                        rescuePlanId: dto.rescuePlanId,
                        dispatcherName: dto.dispatcherName,
                        expectedVersion: dto.expectedVersion,
                    });

                if (!updatedIncident) {
                    throw new OptimisticLockConflictError();
                }

                // Step 2: Verify selected rescue plan belongs to this incident
                const chosenPlan = await this.rescuePlansRepository.findPlanForIncident(
                    manager,
                    incidentId,
                    dto.rescuePlanId,
                );

                if (!chosenPlan) {
                    throw new UnprocessableEntityException(
                        `Rescue plan ${dto.rescuePlanId} does not belong to incident ${incidentId}`,
                    );
                }

                // Re-verify spoilage window has not expired before committing rescue transfer
                if (
                    updatedIncident.createdAt instanceof Date &&
                    !Number.isNaN(updatedIncident.createdAt.getTime()) &&
                    typeof updatedIncident.remainingSpoilageMinutes === 'number'
                ) {
                    const elapsedMinutes = Math.max(
                        0,
                        (Date.now() - updatedIncident.createdAt.getTime()) / 60_000,
                    );
                    const remainingNow =
                        updatedIncident.remainingSpoilageMinutes - elapsedMinutes;

                    if (remainingNow <= 0 || chosenPlan.etaMinutes >= remainingNow) {
                        throw new Stage3CommitGuardError(
                            'RESCUE_SPOILAGE_WINDOW_EXPIRED',
                            `Spoilage window exceeded: rescue ETA (${chosenPlan.etaMinutes} min) exceeds remaining safe window (${Math.max(0, Math.floor(remainingNow))} min)`,
                            {
                                etaMinutes: chosenPlan.etaMinutes,
                                remainingMinutesNow: Math.max(
                                    0,
                                    Math.round(remainingNow * 10) / 10,
                                ),
                            },
                        );
                    }
                }

                // Step 3 (Stage 3 Deterministic Commit Guard):
                // Lock distressed truck + all rescue trucks in ascending UUID order (deadlock-free)
                const rescueTruckIds = chosenPlan.allocationsJson.map((leg) => leg.truckId);
                const allTruckIds = [updatedIncident.truckId, ...rescueTruckIds];
                const lockedTrucks =
                    await this.incidentsRepository.lockTrucksInDeterministicOrder(
                        manager,
                        allTruckIds,
                    );
                const trucksById = new Map<string, Truck>(
                    lockedTrucks.map((t) => [t.id, t]),
                );

                const distressedTruck = trucksById.get(updatedIncident.truckId);
                if (!distressedTruck) {
                    throw new Stage3CommitGuardError(
                        'DISTRESSED_TRUCK_NOT_FOUND',
                        `Distressed truck ${updatedIncident.truckId} not found`,
                        { distressedTruckId: updatedIncident.truckId },
                    );
                }

                // Aggregate rescue pallets per truckId and re-verify capacity + temp zone + status
                const palletsByRescueTruck = new Map<string, number>();
                for (const leg of chosenPlan.allocationsJson) {
                    palletsByRescueTruck.set(
                        leg.truckId,
                        (palletsByRescueTruck.get(leg.truckId) ?? 0) + leg.pallets,
                    );
                }

                for (const [rescueTruckId, requiredPallets] of palletsByRescueTruck.entries()) {
                    const rescueTruck = trucksById.get(rescueTruckId);
                    if (!rescueTruck) {
                        throw new Stage3CommitGuardError(
                            'RESCUE_TRUCK_NOT_FOUND',
                            `Rescue truck ${rescueTruckId} not found`,
                            { rescueTruckId, requiredPallets },
                        );
                    }

                    if (rescueTruck.status !== TruckStatus.ACTIVE) {
                        const statusLabel =
                            rescueTruck.status === TruckStatus.COOLING_FAILURE
                                ? 'Cooling Failure'
                                : rescueTruck.status === TruckStatus.RESCUE_IN_PROGRESS
                                  ? 'Rescue in Progress'
                                  : 'Out of Service';
                        throw new Stage3CommitGuardError(
                            'RESCUE_TRUCK_NOT_ACTIVE',
                            `Rescue truck ${rescueTruck.code} is no longer active (status: ${statusLabel})`,
                            {
                                rescueTruckId: rescueTruck.id,
                                truckCode: rescueTruck.code,
                                status: rescueTruck.status,
                            },
                        );
                    }

                    if (rescueTruck.tempZone !== distressedTruck.tempZone) {
                        throw new Stage3CommitGuardError(
                            'RESCUE_TEMP_MISMATCH',
                            `Rescue truck ${rescueTruck.code} temperature zone mismatch`,
                            {
                                rescueTruckId: rescueTruck.id,
                                truckCode: rescueTruck.code,
                                expectedTempZone: distressedTruck.tempZone,
                                actualTempZone: rescueTruck.tempZone,
                            },
                        );
                    }

                    if (rescueTruck.availablePallets < requiredPallets) {
                        throw new Stage3CommitGuardError(
                            'RESCUE_INSUFFICIENT_CAPACITY',
                            `Rescue truck ${rescueTruck.code} no longer has ${requiredPallets} pallets available (current: ${rescueTruck.availablePallets})`,
                            {
                                rescueTruckId: rescueTruck.id,
                                truckCode: rescueTruck.code,
                                requiredPallets,
                                availablePallets: rescueTruck.availablePallets,
                            },
                        );
                    }
                }

                // Deduct rescue pallet capacity and update distressed truck status
                const trucksToSave: Truck[] = [];
                for (const [rescueTruckId, requiredPallets] of palletsByRescueTruck.entries()) {
                    const rescueTruck = trucksById.get(rescueTruckId)!;
                    rescueTruck.availablePallets -= requiredPallets;
                    trucksToSave.push(rescueTruck);
                }
                distressedTruck.status = TruckStatus.RESCUE_IN_PROGRESS;
                trucksToSave.push(distressedTruck);
                await manager.getRepository(Truck).save(trucksToSave);

                // Transfer active shipment allocations from distressed truck to rescue truck(s)
                const distressedAllocations =
                    await this.incidentsRepository.findActiveAllocationsForTruck(
                        manager,
                        distressedTruck.id,
                    );

                if (distressedAllocations.length > 0 && chosenPlan.allocationsJson.length > 0) {
                    const allocationRepo = manager.getRepository(ShipmentAllocation);
                    const shipmentRepo = manager.getRepository(Shipment);

                    const remainingLegCaps = chosenPlan.allocationsJson.map((leg) => ({
                        truckId: leg.truckId,
                        remaining: leg.pallets,
                    }));
                    let legCursor = 0;

                    const affectedShipmentIds = new Set<string>();
                    const newAllocations: ShipmentAllocation[] = [];

                    for (const oldAlloc of distressedAllocations) {
                        oldAlloc.isActive = false;
                        affectedShipmentIds.add(oldAlloc.shipmentId);

                        let palletsToMove = oldAlloc.pallets;
                        while (palletsToMove > 0 && legCursor < remainingLegCaps.length) {
                            const currentLeg = remainingLegCaps[legCursor];
                            if (currentLeg.remaining <= 0) {
                                legCursor++;
                                continue;
                            }

                            const transferQty = Math.min(palletsToMove, currentLeg.remaining);
                            newAllocations.push(
                                allocationRepo.create({
                                    shipmentId: oldAlloc.shipmentId,
                                    truckId: currentLeg.truckId,
                                    pallets: transferQty,
                                    isActive: true,
                                }),
                            );
                            palletsToMove -= transferQty;
                            currentLeg.remaining -= transferQty;
                        }
                    }

                    await allocationRepo.save(distressedAllocations);
                    if (newAllocations.length > 0) {
                        await allocationRepo.save(newAllocations);
                    }

                    for (const shipmentId of affectedShipmentIds) {
                        await shipmentRepo.update(
                            { id: shipmentId },
                            { status: ShipmentStatus.IN_RESCUE },
                        );
                    }
                }

                // Mark winning plan APPROVED and competing plans SUPERSEDED
                await this.rescuePlansRepository.markApprovedAndSupersedeOthers(
                    manager,
                    incidentId,
                    chosenPlan.id,
                );

                // Append immutable winning approval audit record inside the committing transaction
                await this.auditService.logInTransaction(manager, {
                    eventType: 'RESCUE_APPROVED',
                    actor: dto.dispatcherName,
                    entityType: 'INCIDENT',
                    entityId: incidentId,
                    version: updatedIncident.version,
                    details: {
                        previousVersion: dto.expectedVersion,
                        newVersion: updatedIncident.version,
                        approvedPlanId: chosenPlan.id,
                        planRank: chosenPlan.rank,
                        aiScore: chosenPlan.aiScore,
                        etaMinutes: chosenPlan.etaMinutes,
                        rescueAllocations: chosenPlan.allocationsJson,
                        distressedTruckId: distressedTruck.id,
                        distressedTruckCode: distressedTruck.code,
                    },
                });

                return {
                    previousVersion: dto.expectedVersion,
                    newVersion: updatedIncident.version,
                    approvedPlanId: chosenPlan.id,
                };
            });

            const refreshedIncident =
                await this.incidentsRepository.findIncidentById(incidentId);
            const approvedPlan = refreshedIncident?.rescuePlans?.find(
                (p) => p.id === committed.approvedPlanId,
            );

            this.eventsService?.emit('INCIDENT_RESOLVED', {
                incidentId,
                approvedPlanId: committed.approvedPlanId,
                approvedBy: dto.dispatcherName,
                version: committed.newVersion,
            });
            this.eventsService?.emit('CAPACITY_UPDATED', {
                reason: 'RESCUE_APPROVED',
                incidentId,
            });
            this.eventsService?.emit('AUDIT_LOG_CREATED', {
                eventType: 'RESCUE_APPROVED',
                actor: dto.dispatcherName,
                entityId: incidentId,
                version: committed.newVersion,
            });

            return {
                status: true,
                code: HttpStatus.OK,
                message: `Rescue plan approved by ${dto.dispatcherName} (Rev ${committed.previousVersion} → ${committed.newVersion})`,
                previousVersion: committed.previousVersion,
                newVersion: committed.newVersion,
                dispatcherName: dto.dispatcherName,
                incident: refreshedIncident!,
                approvedPlan: approvedPlan!,
            };
        } catch (error) {
            if (error instanceof OptimisticLockConflictError) {
                const latest = await this.incidentsRepository.findIncidentById(incidentId);
                if (!latest) {
                    throw new NotFoundException(`Cooling incident ${incidentId} not found`);
                }

                // Log losing conflict attempt permanently via independent QueryRunner
                await this.auditService.logIndependent({
                    eventType: 'OVERRIDE_CONFLICT_REJECTED',
                    actor: dto.dispatcherName,
                    entityType: 'INCIDENT',
                    entityId: incidentId,
                    version: latest.version,
                    details: {
                        attemptedPlanId: dto.rescuePlanId,
                        expectedVersion: dto.expectedVersion,
                        currentVersion: latest.version,
                        currentStatus: latest.status,
                        winningDispatcher: latest.approvedBy,
                        winningPlanId: latest.approvedPlanId,
                        reason:
                            latest.status !== IncidentStatus.OPEN
                                ? `Incident already ${latest.status} by ${latest.approvedBy ?? 'another dispatcher'}`
                                : `Stale version: expected v${dto.expectedVersion}, current v${latest.version}`,
                    },
                });

                const statusText =
                    latest.status === IncidentStatus.RESOLVED ? 'Resolved' : 'Open';
                throw new ConflictException({
                    message: `Conflict: incident was already updated by ${latest.approvedBy ?? 'another dispatcher'} (Rev ${latest.version}, status: ${statusText})`,
                    reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
                    expectedVersion: dto.expectedVersion,
                    currentVersion: latest.version,
                    currentStatus: latest.status,
                    approvedBy: latest.approvedBy,
                    approvedPlanId: latest.approvedPlanId,
                });
            }

            if (error instanceof Stage3CommitGuardError) {
                await this.auditService.logIndependent({
                    eventType: 'RESCUE_COMMIT_REJECTED',
                    actor: dto.dispatcherName,
                    entityType: 'INCIDENT',
                    entityId: incidentId,
                    version: dto.expectedVersion,
                    details: {
                        reasonCode: error.reasonCode,
                        reason: error.message,
                        attemptedPlanId: dto.rescuePlanId,
                        ...error.details,
                    },
                });

                throw new ConflictException({
                    message: error.message,
                    reasonCode: error.reasonCode,
                    details: error.details,
                });
            }

            throw error;
        }
    }
}
