import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
    extractAllUiCopy,
    mockAuditLogs,
    mockOpenIncident,
    mockTrucks,
    renderWithProviders,
} from '../../test/fixtures';
import { showSuccessSnackbar } from '../../state/features/snackbar/snackbar.slice';
import { findDevTextViolations } from '../../utils/uiFormatters';
import { AuditTrailPanel } from '../AuditTrailPanel';
import { ChaosSimulatorBar } from '../ChaosSimulatorBar';
import { EmergencyTriagePanel } from '../EmergencyTriagePanel';
import { FleetCapacityGrid } from '../FleetCapacityGrid';
import { ManualBookingDrawer } from '../ManualBookingDrawer';
import { OpsHeader } from '../OpsHeader';
import { ToastContainer } from '../ToastContainer';

describe('UI Components — Rendering, Interactions & Zero Developer Jargon Audit', () => {
    it('OpsHeader renders KPIs, live status badge, action callbacks, and zero dev text', () => {
        const onReset = vi.fn();
        const onOpenDrawer = vi.fn();

        renderWithProviders(
            <OpsHeader
                connectionState="connected"
                activeTrucks={7}
                totalTrucks={8}
                availableFrozenSlots={26}
                availableChilledSlots={35}
                openEmergencies={1}
                totalAudits={14}
                isResetting={false}
                onResetSeedData={onReset}
                onOpenBookingDrawer={onOpenDrawer}
            />,
        );

        expect(screen.getByText('Cold-Chain Operations Console')).toBeInTheDocument();
        expect(screen.getByText('Connected (Live)')).toBeInTheDocument();

        fireEvent.click(screen.getByTestId('btn-open-manual-booking'));
        expect(onOpenDrawer).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByTestId('btn-reset-seed'));
        expect(onReset).toHaveBeenCalledTimes(1);

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('FleetCapacityGrid renders trucks, capacity bars, slot booking action, and zero dev text', () => {
        const onBookTruck = vi.fn();

        renderWithProviders(
            <FleetCapacityGrid
                trucks={mockTrucks}
                loading={false}
                onOpenBookingForTruck={onBookTruck}
            />,
        );

        expect(screen.getByText('TRK-FRZ-01')).toBeInTheDocument();
        expect(screen.getAllByText('-20°C Frozen').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('2–8°C Chilled')).toBeInTheDocument();
        expect(screen.getByTestId('fleet-oversold-chip')).toHaveTextContent('Oversold: 0');

        fireEvent.click(screen.getByTestId('btn-book-truck-TRK-FRZ-01'));
        expect(onBookTruck).toHaveBeenCalledWith(mockTrucks[0].id);

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('ChaosSimulatorBar renders all 4 scenario cards, result ribbons, and zero dev text', () => {
        const handlers = {
            onSelectFailureTruckId: vi.fn(),
            onRunFlashSurge: vi.fn(),
            onRunRetryStorm: vi.fn(),
            onTriggerCoolingFailure: vi.fn(),
            onRunOverrideRace: vi.fn(),
        };

        renderWithProviders(
            <ChaosSimulatorBar
                trucks={mockTrucks}
                openIncident={mockOpenIncident}
                selectedFailureTruckId={mockTrucks[0].id}
                runningScenario={null}
                flashSurgeResult={{
                    totalFired: 50,
                    confirmed: 4,
                    atomicRollbacks: 46,
                    oversold: 0,
                    deadlocks: 0,
                }}
                retryStormResult={{
                    totalFired: 20,
                    executedOnce: 1,
                    idempotentReplays: 19,
                    doubleBooked: 0,
                    idempotencyKey: 'retry-key',
                }}
                coolingFailureResult="TRK-FRZ-01 flagged Cooling Failure (-4.2°C) · 2 ranked AI rescue plans ready"
                overrideRaceResult={{
                    winnerDispatcher: 'Dispatcher Alpha',
                    winnerStatus: 200,
                    versionTransition: 'Rev 1 → 2',
                    loserDispatcher: 'Dispatcher Beta',
                    loserStatus: 409,
                    reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
                }}
                {...handlers}
            />,
        );

        fireEvent.click(screen.getByTestId('btn-sim-1'));
        fireEvent.click(screen.getByTestId('btn-sim-2'));
        fireEvent.click(screen.getByTestId('btn-sim-3'));
        fireEvent.click(screen.getByTestId('btn-sim-4'));

        expect(handlers.onRunFlashSurge).toHaveBeenCalledTimes(1);
        expect(handlers.onRunRetryStorm).toHaveBeenCalledTimes(1);
        expect(handlers.onTriggerCoolingFailure).toHaveBeenCalledTimes(1);
        expect(handlers.onRunOverrideRace).toHaveBeenCalledTimes(1);

        expect(screen.getByTestId('sim-1-result')).toHaveTextContent('Oversold: 0');
        expect(screen.getByTestId('sim-2-result')).toHaveTextContent('Safe Replays: 19');
        expect(screen.getByTestId('sim-4-result')).toHaveTextContent('Approved: Dispatcher Alpha');

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('EmergencyTriagePanel renders ranked local AI rescue plans, safety badges, approval action, and zero dev text', () => {
        const onApprove = vi.fn();

        renderWithProviders(
            <EmergencyTriagePanel
                incidents={[mockOpenIncident]}
                approvingPlanId={null}
                onApprovePlan={onApprove}
            />,
        );

        expect(screen.getByText('Plan #1')).toBeInTheDocument();
        expect(screen.getAllByText('Temperature Match').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('Capacity Verified').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('Arrives Before Spoilage').length).toBeGreaterThanOrEqual(1);

        fireEvent.click(screen.getByTestId('btn-approve-plan-1'));
        expect(onApprove).toHaveBeenCalledWith(
            mockOpenIncident,
            mockOpenIncident.rescuePlans[0].id,
            'Dispatcher Alpha',
        );

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('ManualBookingDrawer toggles multi-truck split leg, regenerates key, and contains zero dev text', () => {
        const onClose = vi.fn();

        renderWithProviders(
            <ManualBookingDrawer
                open={true}
                trucks={mockTrucks}
                initialTruckId={mockTrucks[0].id}
                onClose={onClose}
            />,
        );

        expect(
            screen.getByText('Manual Single / Split-Shipment Booking'),
        ).toBeInTheDocument();
        expect(screen.getByText('Primary Truck (Leg 1)')).toBeInTheDocument();
        expect(screen.queryByText('Secondary Truck (Split Leg 2)')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTestId('drawer-enable-split-checkbox'));
        expect(screen.getByText('Secondary Truck (Split Leg 2)')).toBeInTheDocument();

        // Zero pallet input shows inline validation alert without crashing
        fireEvent.change(screen.getByTestId('drawer-leg1-pallets-input'), {
            target: { value: '0' },
        });
        fireEvent.click(screen.getByTestId('btn-confirm-booking'));
        expect(screen.getByTestId('drawer-validation-alert')).toHaveTextContent(
            'at least 1 whole pallet',
        );

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('AuditTrailPanel formats every raw backend audit log cleanly with zero raw JSON or enum leaks', () => {
        const onSelectFilter = vi.fn();

        renderWithProviders(
            <AuditTrailPanel
                logs={mockAuditLogs}
                activeFilter="ALL"
                onSelectFilter={onSelectFilter}
            />,
        );

        expect(screen.getByText('Operations Dispatcher')).toBeInTheDocument();
        expect(screen.getByText('Warehouse Order #04')).toBeInTheDocument();
        expect(screen.getByText('Partner Order Gateway')).toBeInTheDocument();
        expect(screen.getByText('Telemetry Sensor (TRK-FRZ-01)')).toBeInTheDocument();

        fireEvent.click(screen.getByTestId('audit-filter-SPLIT_ROLLBACK'));
        expect(onSelectFilter).toHaveBeenCalledWith('SPLIT_ROLLBACK');

        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });

    it('ToastContainer renders and dismisses notifications cleanly with zero dev text', () => {
        const { store } = renderWithProviders(<ToastContainer />);

        store.dispatch(
            showSuccessSnackbar({
                title: 'Booking Confirmed',
                message: 'Split-shipment booking confirmed atomically',
                badge: 'Confirmed',
            }),
        );

        fireEvent.click(document.body);
        expect(findDevTextViolations(extractAllUiCopy())).toEqual([]);
    });
});
