import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Container, Grid } from 'convertupleads-theme';
import { AuditTrailPanel } from './components/AuditTrailPanel';
import { ChaosSimulatorBar } from './components/ChaosSimulatorBar';
import { EmergencyTriagePanel } from './components/EmergencyTriagePanel';
import { FleetCapacityGrid } from './components/FleetCapacityGrid';
import { ManualBookingDrawer } from './components/ManualBookingDrawer';
import { OpsHeader } from './components/OpsHeader';
import { ToastContainer } from './components/ToastContainer';
import { useSseStream } from './hooks/useSseStream';
import {
    selectAuditEventFilter,
    selectAuditLogList,
} from './state/features/audit/audit.selector';
import {
    getAuditLogList,
    setAuditEventFilter,
} from './state/features/audit/audit.slice';
import {
    selectTruckList,
    selectTruckListLoading,
} from './state/features/fleet/fleet.selector';
import { getHubList, getTruckList } from './state/features/fleet/fleet.slice';
import {
    selectApprovingPlanId,
    selectCoolingFailureLoading,
    selectCoolingFailureSummary,
    selectIncidentList,
    selectOpenIncident,
} from './state/features/incidents/incidents.selector';
import {
    approveRescuePlan,
    getIncidentList,
    triggerCoolingFailure,
} from './state/features/incidents/incidents.slice';
import {
    selectFlashSurgeLoading,
    selectFlashSurgeResult,
    selectOverrideRaceLoading,
    selectOverrideRaceResult,
    selectResetSeedLoading,
    selectRetryStormLoading,
    selectRetryStormResult,
} from './state/features/simulator/simulator.selector';
import {
    resetSeedData,
    runFlashSurge,
    runOverrideRace,
    runRetryStorm,
} from './state/features/simulator/simulator.slice';
import { CoolingIncident } from './types/coldchain.types';
import styles from './App.module.scss';

function App() {
    const dispatch = useDispatch();

    // Redux selectors (all server state flows from Redux store)
    const trucks = useSelector(selectTruckList);
    const trucksLoading = useSelector(selectTruckListLoading);
    const incidents = useSelector(selectIncidentList);
    const openIncident = useSelector(selectOpenIncident);
    const auditLogs = useSelector(selectAuditLogList);
    const auditFilter = useSelector(selectAuditEventFilter);

    const isResetting = useSelector(selectResetSeedLoading);
    const flashSurgeLoading = useSelector(selectFlashSurgeLoading);
    const flashSurgeResult = useSelector(selectFlashSurgeResult);
    const retryStormLoading = useSelector(selectRetryStormLoading);
    const retryStormResult = useSelector(selectRetryStormResult);
    const coolingFailureLoading = useSelector(selectCoolingFailureLoading);
    const coolingFailureResult = useSelector(selectCoolingFailureSummary);
    const overrideRaceLoading = useSelector(selectOverrideRaceLoading);
    const overrideRaceResult = useSelector(selectOverrideRaceResult);
    const approvingPlanId = useSelector(selectApprovingPlanId);

    // Local UI-only state
    const [selectedFailureTruckId, setSelectedFailureTruckId] = useState('');
    const [bookingDrawerOpen, setBookingDrawerOpen] = useState(false);
    const [bookingDrawerTruckId, setBookingDrawerTruckId] = useState<string | null>(null);

    const dispatchRefreshAll = useCallback(() => {
        dispatch(getTruckList());
        dispatch(getIncidentList());
        dispatch(getAuditLogList(undefined));
    }, [dispatch]);

    useEffect(() => {
        dispatch(getHubList());
        dispatchRefreshAll();
    }, [dispatch, dispatchRefreshAll]);

    useEffect(() => {
        const activeTrucks = trucks.filter((t) => t.status === 'ACTIVE');
        if (activeTrucks.some((t) => t.id === selectedFailureTruckId)) {
            return;
        }
        const withCargo = activeTrucks.find((t) => t.bookedPallets > 0);
        setSelectedFailureTruckId(withCargo?.id ?? activeTrucks[0]?.id ?? '');
    }, [trucks, selectedFailureTruckId]);

    const { connectionState } = useSseStream(() => {
        dispatchRefreshAll();
    });

    const runningScenario = flashSurgeLoading
        ? 1
        : retryStormLoading
          ? 2
          : coolingFailureLoading
            ? 3
            : overrideRaceLoading
              ? 4
              : null;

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

    const handleResetSeedData = () => {
        dispatch(resetSeedData());
    };

    const handleRunFlashSurge = () => {
        dispatch(runFlashSurge({ trucks }));
    };

    const handleRunRetryStorm = () => {
        dispatch(runRetryStorm({ trucks }));
    };

    const handleTriggerCoolingFailure = () => {
        const target = trucks.find((t) => t.id === selectedFailureTruckId);
        if (!target) return;

        const spikeTemp = target.tempZone === 'FROZEN_MINUS_20' ? -4.2 : 14.6;
        dispatch(
            triggerCoolingFailure({
                idempotencyKey: `sim3-iot-${target.code}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                truckId: target.id,
                truckCode: target.code,
                currentTempC: spikeTemp,
                actor: `Telemetry Sensor (${target.code})`,
            }),
        );
    };

    const handleRunOverrideRace = () => {
        if (!openIncident) return;
        dispatch(runOverrideRace({ incident: openIncident }));
    };

    const handleApproveSinglePlan = (
        incident: CoolingIncident,
        rescuePlanId: string,
        dispatcherName: string,
    ) => {
        dispatch(
            approveRescuePlan({
                incidentId: incident.id,
                rescuePlanId,
                expectedVersion: incident.version,
                dispatcherName,
            }),
        );
    };

    return (
        <Box className={styles.pageRoot}>
            <ToastContainer />

            <Container maxWidth="xl">
                <Box className={styles.contentStack}>
                    <OpsHeader
                        connectionState={connectionState}
                        activeTrucks={kpis.activeTrucks}
                        totalTrucks={trucks.length}
                        availableFrozenSlots={kpis.availableFrozenSlots}
                        availableChilledSlots={kpis.availableChilledSlots}
                        openEmergencies={kpis.openEmergencies}
                        totalAudits={auditLogs.length}
                        isResetting={isResetting}
                        onResetSeedData={handleResetSeedData}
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
                        isResetting={isResetting}
                        flashSurgeResult={flashSurgeResult}
                        retryStormResult={retryStormResult}
                        coolingFailureResult={coolingFailureResult}
                        overrideRaceResult={overrideRaceResult}
                        onRunFlashSurge={handleRunFlashSurge}
                        onRunRetryStorm={handleRunRetryStorm}
                        onTriggerCoolingFailure={handleTriggerCoolingFailure}
                        onRunOverrideRace={handleRunOverrideRace}
                    />

                    <Grid container spacing={2.5} alignItems="flex-start">
                        <Grid item xs={12} lg={7}>
                            <FleetCapacityGrid
                                trucks={trucks}
                                loading={trucksLoading}
                                onOpenBookingForTruck={(truckId) => {
                                    setBookingDrawerTruckId(truckId);
                                    setBookingDrawerOpen(true);
                                }}
                            />
                        </Grid>
                        <Grid item xs={12} lg={5}>
                            <EmergencyTriagePanel
                                incidents={incidents}
                                approvingPlanId={approvingPlanId}
                                onApprovePlan={handleApproveSinglePlan}
                            />
                        </Grid>
                    </Grid>

                    <AuditTrailPanel
                        logs={auditLogs}
                        activeFilter={auditFilter}
                        onSelectFilter={(filter) => dispatch(setAuditEventFilter(filter))}
                    />
                </Box>
            </Container>

            <ManualBookingDrawer
                open={bookingDrawerOpen}
                trucks={trucks}
                initialTruckId={bookingDrawerTruckId}
                onClose={() => setBookingDrawerOpen(false)}
            />
        </Box>
    );
}

export default App;
