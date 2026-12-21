import React from 'react';
import {
    CoolingIncident,
    FlashSurgeSummary,
    OverrideRaceSummary,
    RetryStormSummary,
    Truck,
} from '../types/coldchain.types';

interface ChaosSimulatorBarProps {
    trucks: Truck[];
    openIncident: CoolingIncident | null;
    selectedFailureTruckId: string;
    onSelectFailureTruckId: (truckId: string) => void;
    runningScenario: number | null;
    flashSurgeResult: FlashSurgeSummary | null;
    retryStormResult: RetryStormSummary | null;
    coolingFailureResult: string | null;
    overrideRaceResult: OverrideRaceSummary | null;
    onRunFlashSurge: () => void;
    onRunRetryStorm: () => void;
    onTriggerCoolingFailure: () => void;
    onRunOverrideRace: () => void;
}

export const ChaosSimulatorBar: React.FC<ChaosSimulatorBarProps> = ({
    trucks,
    openIncident,
    selectedFailureTruckId,
    onSelectFailureTruckId,
    runningScenario,
    flashSurgeResult,
    retryStormResult,
    coolingFailureResult,
    overrideRaceResult,
    onRunFlashSurge,
    onRunRetryStorm,
    onTriggerCoolingFailure,
    onRunOverrideRace,
}) => {
    const activeTrucks = trucks.filter((t) => t.status === 'ACTIVE');
    const canRunRace =
        Boolean(openIncident) &&
        (openIncident?.rescuePlans?.filter((p) => p.status === 'PROPOSED').length ?? 0) >= 2;

    return (
        <section className="simulator-banner" aria-label="Chaos & Scenario Simulators">
            <div className="simulator-banner-title">
                <span>⚡ Chaos &amp; Concurrency Verification Simulators</span>
                <span className="simulator-banner-sub">
                    One-click live proofs against PostgreSQL row locks, idempotency keys, local AI triage &amp; optimistic concurrency
                </span>
            </div>

            <div className="simulator-grid">
                {/* Scenario 1: Flash-Surge & Split-Booking */}
                <div className="sim-card sim-card-1">
                    <div className="sim-card-head">
                        <span className="sim-step">Scenario 1</span>
                        <h3>Flash-Surge &amp; Split-Booking</h3>
                    </div>
                    <p className="sim-desc">
                        Fires 50 concurrent single &amp; bidirectional split-shipment bookings against tight capacity.
                    </p>
                    <button
                        type="button"
                        className="btn btn-sim btn-sim-cyan"
                        onClick={onRunFlashSurge}
                        disabled={runningScenario !== null || activeTrucks.length < 2}
                        data-testid="btn-sim-1"
                    >
                        {runningScenario === 1 ? 'Firing 50 Requests...' : 'Run 50-Req Flash Surge'}
                    </button>
                    {flashSurgeResult && (
                        <div className="sim-result sim-result-ok" data-testid="sim-1-result">
                            Confirmed: <strong>{flashSurgeResult.confirmed}</strong> | Atomic Rollbacks:{' '}
                            <strong>{flashSurgeResult.atomicRollbacks}</strong> | Oversold:{' '}
                            <strong>{flashSurgeResult.oversold}</strong>
                            {flashSurgeResult.deadlocks > 0
                                ? ` | Deadlocks: ${flashSurgeResult.deadlocks}`
                                : ''}
                        </div>
                    )}
                </div>

                {/* Scenario 2: ERP & IoT Retry Storm */}
                <div className="sim-card sim-card-2">
                    <div className="sim-card-head">
                        <span className="sim-step">Scenario 2</span>
                        <h3>ERP &amp; IoT Retry Storm</h3>
                    </div>
                    <p className="sim-desc">
                        Fires 20 simultaneous identical bookings sharing the exact same <code>Idempotency-Key</code>.
                    </p>
                    <button
                        type="button"
                        className="btn btn-sim btn-sim-indigo"
                        onClick={onRunRetryStorm}
                        disabled={runningScenario !== null || activeTrucks.length === 0}
                        data-testid="btn-sim-2"
                    >
                        {runningScenario === 2 ? 'Firing 20 Duplicates...' : 'Run 20x Retry Storm'}
                    </button>
                    {retryStormResult && (
                        <div className="sim-result sim-result-replay" data-testid="sim-2-result">
                            <span className="badge-replay">IDEMPOTENT REPLAY</span>{' '}
                            Executed Once: <strong>{retryStormResult.executedOnce}</strong> | Idempotent
                            Replays: <strong>{retryStormResult.idempotentReplays}</strong> | Double-Booked:{' '}
                            <strong>{retryStormResult.doubleBooked}</strong>
                        </div>
                    )}
                </div>

                {/* Scenario 3: Mid-Route Cooling Failure */}
                <div className="sim-card sim-card-3">
                    <div className="sim-card-head">
                        <span className="sim-step">Scenario 3</span>
                        <h3>Mid-Route Cooling Failure</h3>
                    </div>
                    <div className="sim-select-row">
                        <select
                            className="sim-select"
                            value={selectedFailureTruckId}
                            onChange={(e) => onSelectFailureTruckId(e.target.value)}
                            disabled={activeTrucks.length === 0}
                            data-testid="sim-3-truck-select"
                        >
                            {activeTrucks.length === 0 ? (
                                <option value="">No active trucks (Reset first)</option>
                            ) : (
                                activeTrucks.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2-8°C'} ·{' '}
                                        {t.bookedPallets}p cargo)
                                    </option>
                                ))
                            )}
                        </select>
                    </div>
                    <button
                        type="button"
                        className="btn btn-sim btn-sim-rose"
                        onClick={onTriggerCoolingFailure}
                        disabled={runningScenario !== null || !selectedFailureTruckId}
                        data-testid="btn-sim-3"
                    >
                        {runningScenario === 3 ? 'Triggering Alert...' : 'Trigger Cooling Failure'}
                    </button>
                    {coolingFailureResult && (
                        <div className="sim-result sim-result-alert" data-testid="sim-3-result">
                            {coolingFailureResult}
                        </div>
                    )}
                </div>

                {/* Scenario 4: Simultaneous Dispatcher Override Race */}
                <div className="sim-card sim-card-4">
                    <div className="sim-card-head">
                        <span className="sim-step">Scenario 4</span>
                        <h3>Dispatcher Override Race</h3>
                    </div>
                    <p className="sim-desc">
                        Fires competing approvals (<code>Dispatcher Alpha</code> vs{' '}
                        <code>Dispatcher Beta</code>) at the exact same millisecond.
                    </p>
                    <button
                        type="button"
                        className="btn btn-sim btn-sim-amber"
                        onClick={onRunOverrideRace}
                        disabled={runningScenario !== null || !canRunRace}
                        title={
                            canRunRace
                                ? 'Fire simultaneous approvals for active incident'
                                : 'Trigger Scenario 3 first to open an incident with 2+ rescue plans'
                        }
                        data-testid="btn-sim-4"
                    >
                        {runningScenario === 4
                            ? 'Racing Approvals...'
                            : canRunRace
                              ? `Race Approval (v${openIncident!.version})`
                              : 'Open Incident First (Sim 3)'}
                    </button>
                    {overrideRaceResult && (
                        <div className="sim-result sim-result-conflict" data-testid="sim-4-result">
                            Winner: <strong>{overrideRaceResult.winnerStatus} OK</strong> (
                            {overrideRaceResult.versionTransition}) | Loser:{' '}
                            <strong>{overrideRaceResult.loserStatus} Conflict</strong> (Rejected)
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};
