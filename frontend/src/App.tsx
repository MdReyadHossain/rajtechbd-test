import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuditTrailPanel } from './components/AuditTrailPanel';
import { ChaosSimulatorBar } from './components/ChaosSimulatorBar';
import { EmergencyTriagePanel } from './components/EmergencyTriagePanel';
import { FleetCapacityGrid } from './components/FleetCapacityGrid';
import { ManualBookingDrawer } from './components/ManualBookingDrawer';
import { OpsHeader } from './components/OpsHeader';
import { ToastContainer } from './components/ToastContainer';
import { useSseStream } from './hooks/useSseStream';
import {
    approveIncident,
    createBooking,
    getAuditLogs,
    getIncidents,
    getTrucks,
    resetSeedData,
    sendIotAlert,
} from './services/api/coldchain.api';
import {
    ApiCallResult,
    AuditLog,
    BookingResponseBody,
    CoolingIncident,
    FlashSurgeSummary,
    OverrideRaceSummary,
    RetryStormSummary,
    ToastItem,
    Truck,
} from './types/coldchain.types';

function uniqueKey(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function App() {
    const [trucks, setTrucks] = useState<Truck[]>([]);
    const [incidents, setIncidents] = useState<CoolingIncident[]>([]);
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);

    const [auditFilter, setAuditFilter] = useState('ALL');
    const [selectedFailureTruckId, setSelectedFailureTruckId] = useState('');
    const [runningScenario, setRunningScenario] = useState<number | null>(null);
    const [isResetting, setIsResetting] = useState(false);
    const [approvingPlanId, setApprovingPlanId] = useState<string | null>(null);

    const [bookingDrawerOpen, setBookingDrawerOpen] = useState(false);
    const [bookingDrawerTruckId, setBookingDrawerTruckId] = useState<string | null>(null);

    const [flashSurgeResult, setFlashSurgeResult] = useState<FlashSurgeSummary | null>(null);
    const [retryStormResult, setRetryStormResult] = useState<RetryStormSummary | null>(null);
    const [coolingFailureResult, setCoolingFailureResult] = useState<string | null>(null);
    const [overrideRaceResult, setOverrideRaceResult] = useState<OverrideRaceSummary | null>(null);

    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const pushToast = useCallback(
        (toast: Omit<ToastItem, 'id'>) => {
            const id = uniqueKey('toast');
            setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 5));
            window.setTimeout(() => {
                setToasts((prev) => prev.filter((item) => item.id !== id));
            }, 6000);
        },
        [],
    );

    const dismissToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const refreshAll = useCallback(async () => {
        try {
            const [nextTrucks, nextIncidents, nextAudits] = await Promise.all([
                getTrucks(),
                getIncidents(),
                getAuditLogs('ALL', 200),
            ]);
            setTrucks(nextTrucks);
            setIncidents(nextIncidents);
            setAuditLogs(nextAudits);

            setSelectedFailureTruckId((current) => {
                const activeTrucks = nextTrucks.filter((t) => t.status === 'ACTIVE');
                if (activeTrucks.some((t) => t.id === current)) {
                    return current;
                }
                const withCargo = activeTrucks.find((t) => t.bookedPallets > 0);
                return withCargo?.id ?? activeTrucks[0]?.id ?? '';
            });
        } catch (error) {
            pushToast({
                variant: 'error',
                title: 'Sync Error',
                message:
                    error instanceof Error
                        ? error.message
                        : 'Failed to refresh live operations state.',
            });
        } finally {
            setLoading(false);
        }
    }, [pushToast]);

    useEffect(() => {
        void refreshAll();
    }, [refreshAll]);

    const { connectionState } = useSseStream(() => {
        void refreshAll();
    });

    const kpis = useMemo(() => {
        const activeTrucks = trucks.filter((t) => t.status === 'ACTIVE').length;
        const availableFrozenSlots = trucks
            .filter((t) => t.status === 'ACTIVE' && t.tempZone === 'FROZEN_MINUS_20')
            .reduce((sum, t) => sum + t.availablePallets, 0);
        const availableChilledSlots = trucks
            .filter((t) => t.status === 'ACTIVE' && t.tempZone === 'CHILLED_2_TO_8')
            .reduce((sum, t) => sum + t.availablePallets, 0);
        const openEmergencies = incidents.filter((i) => i.status === 'OPEN').length;

        return {
            activeTrucks,
            availableFrozenSlots,
            availableChilledSlots,
            openEmergencies,
        };
    }, [trucks, incidents]);

    const openIncident = useMemo(
        () => incidents.find((i) => i.status === 'OPEN') ?? null,
        [incidents],
    );

    const handleResetSeedData = async () => {
        setIsResetting(true);
        try {
            await resetSeedData();
            setFlashSurgeResult(null);
            setRetryStormResult(null);
            setCoolingFailureResult(null);
            setOverrideRaceResult(null);
            setAuditFilter('ALL');
            await refreshAll();
            pushToast({
                variant: 'success',
                title: 'Seed Data Reset',
                message: 'Restored 4 regional hubs, 8 refrigerated trucks, and 3 pre-booked active shipments.',
            });
        } catch (error) {
            pushToast({
                variant: 'error',
                title: 'Reset Failed',
                message: error instanceof Error ? error.message : 'Unable to reset database.',
            });
        } finally {
            setIsResetting(false);
        }
    };

    // Scenario 1: Flash-Surge & Split-Booking Test (50 concurrent requests)
    const handleRunFlashSurge = async () => {
        const activeFrozen = trucks.filter(
            (t) => t.status === 'ACTIVE' && t.tempZone === 'FROZEN_MINUS_20',
        );
        const pool =
            activeFrozen.length >= 2
                ? activeFrozen
                : trucks.filter((t) => t.status === 'ACTIVE');

        if (pool.length < 2) {
            pushToast({
                variant: 'warning',
                title: 'Need Active Trucks',
                message: 'Reset seed data first so at least 2 active trucks are available.',
            });
            return;
        }

        const truckA = pool[0];
        const truckB = pool[1];
        const tempZone = truckA.tempZone;
        const runId = Date.now();

        setRunningScenario(1);
        try {
            const requests = Array.from({ length: 50 }, (_, idx) => {
                const key = `sim1-surge-${runId}-${idx}`;
                // Mix of single-truck orders and bidirectional split-shipment orders (A->B and B->A)
                let legs: Array<{ truckId: string; pallets: number }>;
                if (idx % 3 === 0) {
                    legs = [{ truckId: truckA.id, pallets: 2 }];
                } else if (idx % 3 === 1) {
                    legs = [
                        { truckId: truckA.id, pallets: 2 },
                        { truckId: truckB.id, pallets: 3 },
                    ];
                } else {
                    legs = [
                        { truckId: truckB.id, pallets: 3 },
                        { truckId: truckA.id, pallets: 2 },
                    ];
                }

                return createBooking(key, {
                    cargoType: idx % 3 === 0 ? 'Surge Vaccine Crate' : 'Split Cold-Chain Order',
                    tempZone,
                    actor: `ERP-SURGE-${String(idx + 1).padStart(2, '0')}`,
                    legs,
                });
            });

            const results = await Promise.all(requests);
            const confirmed = results.filter((r) => r.status === 201).length;
            const atomicRollbacks = results.filter(
                (r) => r.status === 409 || r.status === 422,
            ).length;
            const deadlocks = results.filter((r) => r.status >= 500).length;

            const updatedTrucks = await getTrucks();
            const oversold = updatedTrucks.filter(
                (t) => t.availablePallets < 0 || t.bookedPallets > t.totalCapacity,
            ).length;

            const summary: FlashSurgeSummary = {
                totalFired: 50,
                confirmed,
                atomicRollbacks,
                oversold,
                deadlocks,
            };
            setFlashSurgeResult(summary);
            await refreshAll();

            pushToast({
                variant: oversold === 0 && deadlocks === 0 ? 'success' : 'error',
                title: 'Scenario 1 Complete (50 Concurrent Requests)',
                message: `Confirmed: ${confirmed} | Atomic Rollbacks: ${atomicRollbacks} | Oversold: ${oversold} | Deadlocks: ${deadlocks}`,
                badge: 'ZERO OVERSELL',
            });
        } finally {
            setRunningScenario(null);
        }
    };

    // Scenario 2: ERP & IoT Retry Storm (20 identical simultaneous requests with same Idempotency-Key)
    const handleRunRetryStorm = async () => {
        const target =
            trucks.find(
                (t) =>
                    t.status === 'ACTIVE' &&
                    t.tempZone === 'FROZEN_MINUS_20' &&
                    t.availablePallets >= 2,
            ) || trucks.find((t) => t.status === 'ACTIVE' && t.availablePallets >= 1);

        if (!target) {
            pushToast({
                variant: 'warning',
                title: 'No Spare Capacity',
                message: 'Click Reset Seed Data first so an active truck has spare pallet slots.',
            });
            return;
        }

        const palletsToBook = Math.min(2, target.availablePallets);
        const beforeAvailable = target.availablePallets;
        const sharedKey = uniqueKey('sim2-retry-storm');

        setRunningScenario(2);
        try {
            const results = await Promise.all(
                Array.from({ length: 20 }, () =>
                    createBooking(sharedKey, {
                        cargoType: 'ERP Retry-Storm Biologics',
                        tempZone: target.tempZone,
                        actor: 'ERP-RETRY-GATEWAY',
                        legs: [{ truckId: target.id, pallets: palletsToBook }],
                    }),
                ),
            );

            const executedOnce = results.filter(
                (r) => r.status === 201 && !r.isIdempotentReplay,
            ).length;
            const idempotentReplays = results.filter((r) => r.isIdempotentReplay).length;

            const afterTrucks = await getTrucks();
            const afterTarget = afterTrucks.find((t) => t.id === target.id);
            const deducted = afterTarget ? beforeAvailable - afterTarget.availablePallets : 0;
            const doubleBooked = Math.max(0, deducted - palletsToBook);

            setRetryStormResult({
                totalFired: 20,
                executedOnce,
                idempotentReplays,
                doubleBooked,
                idempotencyKey: sharedKey,
            });
            await refreshAll();

            pushToast({
                variant: doubleBooked === 0 ? 'info' : 'error',
                title: 'Scenario 2 Complete (20x Retry Storm)',
                message: `Executed Once: ${executedOnce} | Replays: ${idempotentReplays} | Double-Booked: ${doubleBooked} (${target.code} deducted ${deducted} pallets)`,
                badge: 'IDEMPOTENT REPLAY',
            });
        } finally {
            setRunningScenario(null);
        }
    };

    // Scenario 3: Trigger Mid-Route Cooling Failure
    const handleTriggerCoolingFailure = async () => {
        const target = trucks.find((t) => t.id === selectedFailureTruckId);
        if (!target) return;

        const spikeTemp = target.tempZone === 'FROZEN_MINUS_20' ? -4.2 : 14.6;
        const key = uniqueKey(`sim3-iot-${target.code}`);

        setRunningScenario(3);
        try {
            const res = await sendIotAlert(key, {
                truckId: target.id,
                currentTempC: spikeTemp,
                alertType: 'COOLING_FAILURE',
                actor: `IOT-SENSOR-${target.code}`,
            });

            const plansCount = res.data.incident?.rescuePlans?.length ?? 0;
            setCoolingFailureResult(
                `${target.code} flagged COOLING_FAILURE (${spikeTemp}°C) → ${plansCount} ranked AI rescue plan(s) ready`,
            );
            setOverrideRaceResult(null);
            await refreshAll();

            pushToast({
                variant: 'warning',
                title: `Cooling Failure Triggered: ${target.code}`,
                message: `Local AI Planner generated ${plansCount} deterministic-verified rescue plan(s).`,
                badge: res.isIdempotentReplay ? 'IDEMPOTENT REPLAY' : 'TRIAGE READY',
            });
        } finally {
            setRunningScenario(null);
        }
    };

    // Scenario 4: Simultaneous Dispatcher Override Race
    const handleRunOverrideRace = async () => {
        if (!openIncident) {
            pushToast({
                variant: 'warning',
                title: 'No Open Incident',
                message: 'Run Scenario 3 first to open an active cooling emergency.',
            });
            return;
        }

        const proposed = openIncident.rescuePlans.filter((p) => p.status === 'PROPOSED');
        if (proposed.length < 2) {
            pushToast({
                variant: 'warning',
                title: 'Need 2 Competing Plans',
                message: 'Current incident has fewer than 2 proposed rescue plans.',
            });
            return;
        }

        const [planAlpha, planBeta] = proposed;
        setRunningScenario(4);
        try {
            const [resAlpha, resBeta] = await Promise.all([
                approveIncident(openIncident.id, {
                    rescuePlanId: planAlpha.id,
                    expectedVersion: openIncident.version,
                    dispatcherName: 'Dispatcher Alpha',
                }),
                approveIncident(openIncident.id, {
                    rescuePlanId: planBeta.id,
                    expectedVersion: openIncident.version,
                    dispatcherName: 'Dispatcher Beta',
                }),
            ]);

            const entries = [
                { dispatcher: 'Dispatcher Alpha', res: resAlpha },
                { dispatcher: 'Dispatcher Beta', res: resBeta },
            ];
            const winner = entries.find((e) => e.res.status === 200);
            const loser = entries.find((e) => e.res.status === 409);

            if (winner && loser) {
                const versionTransition = `v${winner.res.data.previousVersion ?? openIncident.version} -> v${winner.res.data.newVersion ?? openIncident.version + 1}`;
                setOverrideRaceResult({
                    winnerDispatcher: winner.dispatcher,
                    winnerStatus: winner.res.status,
                    versionTransition,
                    loserDispatcher: loser.dispatcher,
                    loserStatus: loser.res.status,
                    reasonCode: loser.res.data.reasonCode ?? 'OPTIMISTIC_LOCK_CONFLICT',
                });

                pushToast({
                    variant: 'warning',
                    title: `409 Conflict Resolved (${versionTransition})`,
                    message: `Winner: ${winner.dispatcher} (200 OK). Loser: ${loser.dispatcher} rejected with 409 Conflict and logged in Audit Trail.`,
                    badge: '409 CONFLICT',
                });
            }

            await refreshAll();
        } finally {
            setRunningScenario(null);
        }
    };

    const handleApproveSinglePlan = async (
        incident: CoolingIncident,
        rescuePlanId: string,
        dispatcherName: string,
    ) => {
        setApprovingPlanId(rescuePlanId);
        try {
            const res = await approveIncident(incident.id, {
                rescuePlanId,
                expectedVersion: incident.version,
                dispatcherName,
            });

            if (res.status === 200) {
                pushToast({
                    variant: 'success',
                    title: 'Rescue Plan Dispatched',
                    message: res.data.message,
                    badge: `v${res.data.previousVersion} -> v${res.data.newVersion}`,
                });
            } else {
                pushToast({
                    variant: 'error',
                    title: `HTTP ${res.status} Conflict`,
                    message: res.data.message,
                    badge: res.data.reasonCode ?? 'CONFLICT',
                });
            }

            await refreshAll();
        } finally {
            setApprovingPlanId(null);
        }
    };

    const handleManualBookingCompleted = (result: ApiCallResult<BookingResponseBody>) => {
        void refreshAll();
        if (result.status === 201) {
            pushToast({
                variant: result.isIdempotentReplay ? 'info' : 'success',
                title: result.isIdempotentReplay
                    ? 'Idempotent Booking Replayed'
                    : 'Manual Booking Confirmed',
                message: result.data.message,
                badge: result.isIdempotentReplay ? 'IDEMPOTENT REPLAY' : '201 CREATED',
            });
        } else {
            pushToast({
                variant: 'error',
                title: `Booking Rejected (HTTP ${result.status})`,
                message: result.data.message,
                badge: result.data.rolledBack ? 'ATOMIC ROLLBACK' : result.data.reasonCode,
            });
        }
    };

    return (
        <div className="ops-app">
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />

            <OpsHeader
                connectionState={connectionState}
                activeTrucks={kpis.activeTrucks}
                totalTrucks={trucks.length}
                availableFrozenSlots={kpis.availableFrozenSlots}
                availableChilledSlots={kpis.availableChilledSlots}
                openEmergencies={kpis.openEmergencies}
                totalAudits={auditLogs.length}
                isResetting={isResetting}
                onResetSeedData={() => void handleResetSeedData()}
                onOpenBookingDrawer={() => {
                    setBookingDrawerTruckId(null);
                    setBookingDrawerOpen(true);
                }}
            />

            <ChaosSimulatorBar
                trucks={trucks}
                openIncident={openIncident}
                selectedFailureTruckId={selectedFailureTruckId}
                onSelectFailureTruckId={setSelectedFailureTruckId}
                runningScenario={runningScenario}
                flashSurgeResult={flashSurgeResult}
                retryStormResult={retryStormResult}
                coolingFailureResult={coolingFailureResult}
                overrideRaceResult={overrideRaceResult}
                onRunFlashSurge={() => void handleRunFlashSurge()}
                onRunRetryStorm={() => void handleRunRetryStorm()}
                onTriggerCoolingFailure={() => void handleTriggerCoolingFailure()}
                onRunOverrideRace={() => void handleRunOverrideRace()}
            />

            <main className="workspace-split">
                <FleetCapacityGrid
                    trucks={trucks}
                    loading={loading}
                    onOpenBookingForTruck={(truckId) => {
                        setBookingDrawerTruckId(truckId);
                        setBookingDrawerOpen(true);
                    }}
                />
                <EmergencyTriagePanel
                    incidents={incidents}
                    approvingPlanId={approvingPlanId}
                    onApprovePlan={(inc, planId, dispatcher) =>
                        void handleApproveSinglePlan(inc, planId, dispatcher)
                    }
                />
            </main>

            <AuditTrailPanel
                logs={auditLogs}
                activeFilter={auditFilter}
                onSelectFilter={setAuditFilter}
            />

            <ManualBookingDrawer
                open={bookingDrawerOpen}
                trucks={trucks}
                initialTruckId={bookingDrawerTruckId}
                onClose={() => setBookingDrawerOpen(false)}
                onCompleted={handleManualBookingCompleted}
            />
        </div>
    );
}

export default App;
