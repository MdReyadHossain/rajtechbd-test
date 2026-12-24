import { ConflictException, HttpStatus, NotFoundException } from '@nestjs/common';
import { Response } from 'express';
import { DataSource, EntityManager } from 'typeorm';
import { CoolingIncident } from '../../db/entities/cooling-incident.entity';
import { RescuePlan } from '../../db/entities/rescue-plan.entity';
import { Truck } from '../../db/entities/truck.entity';
import {
    IncidentStatus,
    RescuePlanStatus,
    TempZone,
    TruckStatus,
} from '../../db/enums/cold-chain.enums';
import { AuditService } from '../audit/audit.service';
import { IdempotencyService } from '../bookings/idempotency/idempotency.service';
import { EventsService } from '../events/events.service';
import { IncidentsController } from './incidents.controller';
import { IncidentsRepository } from './incidents.repository';
import { IncidentsService } from './incidents.service';
import { IotAlertsController } from './iot-alerts.controller';
import { IRescuePlanner } from './rescue-plans/rescue-planner.interface';
import { RescuePlansRepository } from './rescue-plans/rescue-plans.repository';

describe('IncidentsController, IotAlertsController & IncidentsService', () => {
    const incidentId = '00000000-0000-4000-8000-000000000101';
    const planId = '00000000-0000-4000-8000-000000000201';
    const distressedTruckId = '00000000-0000-4000-8000-000000000301';
    const rescueTruckId = '00000000-0000-4000-8000-000000000302';

    it('IotAlertsController sets X-Idempotent-Replay header on replay and forwards statusCode', async () => {
        const mockService = {
            ingestIotAlert: jest.fn().mockResolvedValue({
                statusCode: HttpStatus.CREATED,
                replayed: true,
                body: {
                    status: true,
                    code: HttpStatus.CREATED,
                    deduplicated: false,
                    message: 'Incident opened',
                },
            }),
        } as unknown as IncidentsService;

        const controller = new IotAlertsController(mockService);
        const setHeader = jest.fn();
        const status = jest.fn();
        const res = { setHeader, status } as unknown as Response;

        const out = await controller.ingestAlert(
            'iot-key-1',
            {
                truckId: distressedTruckId,
                currentTempC: -3.5,
                alertType: 'COOLING_FAILURE',
            },
            res,
        );

        expect(setHeader).toHaveBeenCalledWith('X-Idempotent-Replay', 'true');
        expect(status).toHaveBeenCalledWith(HttpStatus.CREATED);
        expect(out.deduplicated).toBe(false);
    });

    it('IncidentsController delegates listIncidents and approveIncident', async () => {
        const mockService = {
            listIncidents: jest.fn().mockResolvedValue([{ id: incidentId }]),
            approveIncident: jest.fn().mockResolvedValue({
                status: true,
                code: HttpStatus.OK,
                previousVersion: 1,
                newVersion: 2,
            }),
        } as unknown as IncidentsService;

        const controller = new IncidentsController(mockService);
        const list = await controller.listIncidents();
        expect(list).toHaveLength(1);

        const approved = await controller.approveIncident(incidentId, {
            rescuePlanId: planId,
            expectedVersion: 1,
            dispatcherName: 'Dispatcher Alpha',
        });
        expect(approved.newVersion).toBe(2);
    });

    it('IncidentsService throws NotFoundException when approving unknown incident and ConflictException on stale version', async () => {
        const mockIncidentsRepo = {
            findIncidentById: jest
                .fn()
                .mockResolvedValueOnce(null)
                .mockResolvedValueOnce({
                    id: incidentId,
                    truckId: distressedTruckId,
                    version: 1,
                    status: IncidentStatus.OPEN,
                    rescuePlans: [
                        {
                            id: planId,
                            incidentId,
                            rank: 1,
                            aiScore: 91,
                            etaMinutes: 15,
                            status: RescuePlanStatus.PROPOSED,
                            allocationsJson: [
                                {
                                    truckId: rescueTruckId,
                                    truckCode: 'TRK-FRZ-02',
                                    pallets: 4,
                                    etaMinutes: 15,
                                },
                            ],
                        } as RescuePlan,
                    ],
                } as CoolingIncident)
                .mockResolvedValueOnce({
                    id: incidentId,
                    truckId: distressedTruckId,
                    version: 2,
                    status: IncidentStatus.RESOLVED,
                    approvedBy: 'Dispatcher Alpha',
                    approvedPlanId: planId,
                    rescuePlans: [],
                } as unknown as CoolingIncident),
            tryOptimisticApprove: jest.fn().mockResolvedValue(null),
        } as unknown as IncidentsRepository;

        const mockRescueRepo = {} as RescuePlansRepository;
        const mockPlanner = {} as IRescuePlanner;
        const mockIdempotency = {} as IdempotencyService;
        const mockAudit = {
            logInTransaction: jest.fn(),
            logIndependent: jest.fn().mockResolvedValue(undefined),
        } as unknown as AuditService;
        const mockEvents = { emit: jest.fn() } as unknown as EventsService;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) =>
                cb({} as EntityManager),
            ),
        } as unknown as DataSource;

        const service = new IncidentsService(
            mockDataSource,
            mockIncidentsRepo,
            mockRescueRepo,
            mockPlanner,
            mockIdempotency,
            mockAudit,
            mockEvents,
        );

        await expect(
            service.approveIncident('00000000-0000-4000-8000-000000000999', {
                rescuePlanId: planId,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Beta',
            }),
        ).rejects.toBeInstanceOf(NotFoundException);

        await expect(
            service.approveIncident(incidentId, {
                rescuePlanId: planId,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Beta',
            }),
        ).rejects.toBeInstanceOf(ConflictException);

        expect(mockAudit.logIndependent).toHaveBeenCalledWith(
            expect.objectContaining({
                eventType: 'OVERRIDE_CONFLICT_REJECTED',
                actor: 'Dispatcher Beta',
            }),
        );
    });

    it('IncidentsService Stage 3 guard rejects inactive rescue truck and logs RESCUE_COMMIT_REJECTED', async () => {
        const chosenPlan = {
            id: planId,
            incidentId,
            rank: 1,
            aiScore: 88,
            etaMinutes: 18,
            status: RescuePlanStatus.PROPOSED,
            allocationsJson: [
                {
                    truckId: rescueTruckId,
                    truckCode: 'TRK-FRZ-02',
                    pallets: 4,
                    etaMinutes: 18,
                },
            ],
        } as RescuePlan;

        const mockIncidentsRepo = {
            tryOptimisticApprove: jest.fn().mockResolvedValue({
                id: incidentId,
                truckId: distressedTruckId,
                version: 2,
                status: IncidentStatus.RESOLVED,
            }),
            lockTrucksInDeterministicOrder: jest.fn().mockResolvedValue([
                {
                    id: distressedTruckId,
                    code: 'TRK-FRZ-01',
                    tempZone: TempZone.FROZEN_MINUS_20,
                    status: TruckStatus.COOLING_FAILURE,
                    availablePallets: 8,
                } as Truck,
                {
                    id: rescueTruckId,
                    code: 'TRK-FRZ-02',
                    tempZone: TempZone.FROZEN_MINUS_20,
                    status: TruckStatus.COOLING_FAILURE, // no longer ACTIVE!
                    availablePallets: 10,
                } as Truck,
            ]),
        } as unknown as IncidentsRepository;

        const mockRescuePlansRepo = {
            findPlanForIncident: jest.fn().mockResolvedValue(chosenPlan),
        } as unknown as RescuePlansRepository;

        const mockAudit = {
            logInTransaction: jest.fn(),
            logIndependent: jest.fn().mockResolvedValue(undefined),
        } as unknown as AuditService;

        const mockDataSource = {
            transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) =>
                cb({} as EntityManager),
            ),
        } as unknown as DataSource;

        const service = new IncidentsService(
            mockDataSource,
            mockIncidentsRepo,
            mockRescuePlansRepo,
            {} as IRescuePlanner,
            {} as IdempotencyService,
            mockAudit,
        );

        await expect(
            service.approveIncident(incidentId, {
                rescuePlanId: planId,
                expectedVersion: 1,
                dispatcherName: 'Dispatcher Alpha',
            }),
        ).rejects.toBeInstanceOf(ConflictException);

        expect(mockAudit.logIndependent).toHaveBeenCalledWith(
            expect.objectContaining({
                eventType: 'RESCUE_COMMIT_REJECTED',
            }),
        );
    });
});
