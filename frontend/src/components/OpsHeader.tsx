import React from 'react';
import { SseConnectionState } from '../hooks/useSseStream';

interface OpsHeaderProps {
    connectionState: SseConnectionState;
    activeTrucks: number;
    totalTrucks: number;
    availableFrozenSlots: number;
    availableChilledSlots: number;
    openEmergencies: number;
    totalAudits: number;
    isResetting: boolean;
    onResetSeedData: () => void;
    onOpenBookingDrawer: () => void;
}

export const OpsHeader: React.FC<OpsHeaderProps> = ({
    connectionState,
    activeTrucks,
    totalTrucks,
    availableFrozenSlots,
    availableChilledSlots,
    openEmergencies,
    totalAudits,
    isResetting,
    onResetSeedData,
    onOpenBookingDrawer,
}) => {
    const sseLabel =
        connectionState === 'connected'
            ? 'Connected (Live)'
            : connectionState === 'connecting'
              ? 'Connecting SSE...'
              : 'Reconnecting...';

    return (
        <header className="ops-header-bar">
            <div className="ops-header-top">
                <div className="ops-brand">
                    <div className="ops-brand-mark">❄</div>
                    <div>
                        <h1 className="ops-title">ColdChain Ops Console</h1>
                        <p className="ops-subtitle">
                            Real-Time B2B Cold-Chain Cargo Capacity &amp; Emergency Re-allocation Platform
                        </p>
                    </div>
                </div>

                <div className="ops-header-actions">
                    <span
                        className={`sse-pill sse-${connectionState}`}
                        data-testid="sse-status"
                    >
                        <span className="sse-dot" />
                        {sseLabel}
                    </span>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onOpenBookingDrawer}
                    >
                        + Manual Split-Booking
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={onResetSeedData}
                        disabled={isResetting}
                        data-testid="btn-reset-seed"
                    >
                        {isResetting ? 'Resetting...' : '↺ Reset Seed Data'}
                    </button>
                </div>
            </div>

            <div className="kpi-strip">
                <div className="kpi-card">
                    <span className="kpi-label">Active Trucks</span>
                    <span className="kpi-value">
                        {activeTrucks} <span className="kpi-sub">/ {totalTrucks}</span>
                    </span>
                </div>
                <div className="kpi-card kpi-frozen">
                    <span className="kpi-label">Available Frozen (-20°C)</span>
                    <span className="kpi-value">
                        {availableFrozenSlots} <span className="kpi-sub">pallets</span>
                    </span>
                </div>
                <div className="kpi-card kpi-chilled">
                    <span className="kpi-label">Available Chilled (2–8°C)</span>
                    <span className="kpi-value">
                        {availableChilledSlots} <span className="kpi-sub">pallets</span>
                    </span>
                </div>
                <div className={`kpi-card ${openEmergencies > 0 ? 'kpi-alert' : ''}`}>
                    <span className="kpi-label">Open Emergencies</span>
                    <span className="kpi-value">{openEmergencies}</span>
                </div>
                <div className="kpi-card">
                    <span className="kpi-label">Total Audits</span>
                    <span className="kpi-value">{totalAudits}</span>
                </div>
            </div>
        </header>
    );
};
