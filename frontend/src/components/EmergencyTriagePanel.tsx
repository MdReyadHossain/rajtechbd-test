import React, { useEffect, useState } from 'react';
import { CoolingIncident } from '../types/coldchain.types';

interface EmergencyTriagePanelProps {
    incidents: CoolingIncident[];
    approvingPlanId: string | null;
    onApprovePlan: (
        incident: CoolingIncident,
        rescuePlanId: string,
        dispatcherName: string,
    ) => void;
}

function formatCountdown(createdAt: string, windowMinutes: number, nowMs: number): string {
    const deadlineMs = new Date(createdAt).getTime() + windowMinutes * 60_000;
    const diffSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const EmergencyTriagePanel: React.FC<EmergencyTriagePanelProps> = ({
    incidents,
    approvingPlanId,
    onApprovePlan,
}) => {
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [dispatcherName, setDispatcherName] = useState('Dispatcher Alpha');

    useEffect(() => {
        const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <section className="panel triage-panel" data-testid="emergency-triage-panel">
            <div className="panel-header">
                <div>
                    <h2 className="panel-title">Emergency Triage &amp; Local AI Rescue Planner</h2>
                    <p className="panel-desc">
                        Deterministic hard guardrails + 100% local weighted AI ranking
                    </p>
                </div>

                <label className="dispatcher-picker">
                    <span>Dispatcher:</span>
                    <select
                        value={dispatcherName}
                        onChange={(e) => setDispatcherName(e.target.value)}
                    >
                        <option value="Dispatcher Alpha">Dispatcher Alpha</option>
                        <option value="Dispatcher Beta">Dispatcher Beta</option>
                        <option value="Ops Lead Gamma">Ops Lead Gamma</option>
                    </select>
                </label>
            </div>

            {incidents.length === 0 ? (
                <div className="empty-state">
                    <p>No active cooling emergencies.</p>
                    <p className="empty-hint">
                        Use <strong>Scenario 3 (Mid-Route Cooling Failure)</strong> above to trigger an IoT alert and inspect ranked local AI rescue plans.
                    </p>
                </div>
            ) : (
                <div className="incident-list">
                    {incidents.map((incident) => {
                        const isOpen = incident.status === 'OPEN';
                        const truckCode = incident.truck?.code ?? incident.truckId.slice(0, 8);
                        const countdown = isOpen
                            ? formatCountdown(
                                  incident.createdAt,
                                  incident.remainingSpoilageMinutes,
                                  nowMs,
                              )
                            : 'Rescue Dispatched';

                        return (
                            <article
                                key={incident.id}
                                className={`incident-card ${isOpen ? 'incident-open' : 'incident-dispatched'}`}
                                data-testid={`incident-card-${incident.id}`}
                            >
                                <div className="incident-top">
                                    <div>
                                        <div className="incident-title-row">
                                            <span className="incident-truck">{truckCode}</span>
                                            <span
                                                className={`incident-status ${
                                                    isOpen ? 'status-open' : 'status-resolved'
                                                }`}
                                            >
                                                {incident.status.replace(/_/g, ' ')}
                                            </span>
                                            <span className="version-badge">v{incident.version}</span>
                                        </div>
                                        <div className="incident-meta">
                                            Temp spike: <strong>{incident.reportedTempC.toFixed(1)}°C</strong> ·{' '}
                                            Distressed: <strong>{incident.distressedPallets} pallets</strong>
                                        </div>
                                    </div>

                                    <div className="spoilage-box">
                                        <span className="spoilage-label">
                                            {isOpen ? 'Spoilage Window' : 'Status'}
                                        </span>
                                        <span
                                            className={`spoilage-timer ${isOpen ? 'timer-active' : 'timer-done'}`}
                                        >
                                            {countdown}
                                        </span>
                                    </div>
                                </div>

                                {!isOpen && incident.approvedBy && (
                                    <div className="approved-banner">
                                        ✓ Approved by <strong>{incident.approvedBy}</strong> (version v
                                        {incident.version})
                                    </div>
                                )}

                                {incident.rescuePlans.length === 0 ? (
                                    <div className="no-plans-box">
                                        No feasible safe rescue plan within spoilage window / compatible zone.
                                    </div>
                                ) : (
                                    <div className="plans-list">
                                        {incident.rescuePlans.map((plan) => {
                                            const checks = plan.deterministicChecksJson;
                                            const isApproved = plan.status === 'APPROVED';
                                            const isSuperseded = plan.status === 'SUPERSEDED';

                                            return (
                                                <div
                                                    key={plan.id}
                                                    className={`plan-card ${
                                                        isApproved
                                                            ? 'plan-approved'
                                                            : isSuperseded
                                                              ? 'plan-superseded'
                                                              : ''
                                                    }`}
                                                    data-testid={`rescue-plan-rank-${plan.rank}`}
                                                >
                                                    <div className="plan-head">
                                                        <div className="plan-rank-group">
                                                            <span className="plan-rank">
                                                                Plan #{plan.rank}
                                                            </span>
                                                            <span className="plan-score">
                                                                Score: {plan.aiScore}/100
                                                            </span>
                                                            <span className="plan-eta">
                                                                ETA {plan.etaMinutes}m
                                                            </span>
                                                        </div>
                                                        <span
                                                            className={`plan-status plan-status-${plan.status.toLowerCase()}`}
                                                        >
                                                            {plan.status}
                                                        </span>
                                                    </div>

                                                    <div className="safety-badges">
                                                        <span
                                                            className={`proof-badge ${
                                                                checks.tempMatch ? 'proof-ok' : 'proof-fail'
                                                            }`}
                                                        >
                                                            ✓ Temp Match
                                                        </span>
                                                        <span
                                                            className={`proof-badge ${
                                                                checks.capacityVerified
                                                                    ? 'proof-ok'
                                                                    : 'proof-fail'
                                                            }`}
                                                        >
                                                            ✓ Capacity Verified
                                                        </span>
                                                        <span
                                                            className={`proof-badge ${
                                                                checks.withinSpoilageWindow
                                                                    ? 'proof-ok'
                                                                    : 'proof-fail'
                                                            }`}
                                                        >
                                                            ✓ ETA &lt; Spoilage Window
                                                        </span>
                                                    </div>

                                                    <div className="plan-allocs">
                                                        {plan.allocationsJson.map((leg) => (
                                                            <span
                                                                key={`${plan.id}-${leg.truckId}`}
                                                                className="plan-alloc-pill"
                                                            >
                                                                → {leg.truckCode}: {leg.pallets} pallets (ETA{' '}
                                                                {leg.etaMinutes}m)
                                                            </span>
                                                        ))}
                                                    </div>

                                                    <p className="plan-rationale">{plan.rationale}</p>

                                                    {isOpen && plan.status === 'PROPOSED' && (
                                                        <div className="plan-actions">
                                                            <button
                                                                type="button"
                                                                className="btn btn-approve"
                                                                disabled={approvingPlanId !== null}
                                                                onClick={() =>
                                                                    onApprovePlan(
                                                                        incident,
                                                                        plan.id,
                                                                        dispatcherName,
                                                                    )
                                                                }
                                                            >
                                                                {approvingPlanId === plan.id
                                                                    ? 'Approving...'
                                                                    : `Approve Plan #${plan.rank} (v${incident.version})`}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};
