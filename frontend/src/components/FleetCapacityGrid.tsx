import React from 'react';
import { Truck } from '../types/coldchain.types';

interface FleetCapacityGridProps {
    trucks: Truck[];
    loading: boolean;
    onOpenBookingForTruck: (truckId: string) => void;
}

export const FleetCapacityGrid: React.FC<FleetCapacityGridProps> = ({
    trucks,
    loading,
    onOpenBookingForTruck,
}) => {
    const anyOversold = trucks.some(
        (t) => t.bookedPallets > t.totalCapacity || t.availablePallets < 0,
    );

    return (
        <section className="panel">
            <div className="panel-header">
                <div>
                    <h2 className="panel-title">Live Fleet &amp; Pallet Capacity Grid</h2>
                    <p className="panel-desc">
                        PostgreSQL row-locked inventory (`booked &lt;= total` invariant enforced)
                    </p>
                </div>
                <span className={`invariant-pill ${anyOversold ? 'invariant-fail' : 'invariant-ok'}`}>
                    {anyOversold ? '⚠ INVARIANT VIOLATION' : '✓ Oversold: 0'}
                </span>
            </div>

            {loading && trucks.length === 0 ? (
                <div className="empty-state">Loading live fleet telemetry...</div>
            ) : (
                <div className="fleet-grid" data-testid="fleet-grid">
                    {trucks.map((truck) => {
                        const isFrozen = truck.tempZone === 'FROZEN_MINUS_20';
                        const isCoolingFailure = truck.status === 'COOLING_FAILURE';
                        const isSafe =
                            truck.bookedPallets <= truck.totalCapacity &&
                            truck.availablePallets >= 0;
                        const fillPercent = Math.min(
                            100,
                            Math.max(0, Math.round((truck.bookedPallets / truck.totalCapacity) * 100)),
                        );

                        return (
                            <article
                                key={truck.id}
                                className={`truck-card ${isCoolingFailure ? 'truck-card-alert' : ''}`}
                                data-testid={`truck-card-${truck.code}`}
                            >
                                <div className="truck-card-top">
                                    <div>
                                        <div className="truck-code-row">
                                            <span className="truck-code">{truck.code}</span>
                                            <span
                                                className={`zone-badge ${isFrozen ? 'zone-frozen' : 'zone-chilled'}`}
                                            >
                                                {isFrozen ? '-20°C Frozen' : '2–8°C Chilled'}
                                            </span>
                                        </div>
                                        <div className="truck-route">
                                            {truck.originHub?.code ?? 'N/A'} →{' '}
                                            {truck.destinationHub?.code ?? 'N/A'}
                                        </div>
                                    </div>

                                    <div className="truck-status-col">
                                        <span
                                            className={`truck-status status-${truck.status.toLowerCase()}`}
                                        >
                                            {truck.status.replace(/_/g, ' ')}
                                        </span>
                                        <span
                                            className={`truck-temp ${isCoolingFailure ? 'temp-danger' : ''}`}
                                        >
                                            {truck.currentTempC.toFixed(1)}°C
                                        </span>
                                    </div>
                                </div>

                                <div className="capacity-block">
                                    <div className="capacity-meta">
                                        <span>
                                            <strong>{truck.bookedPallets}</strong> / {truck.totalCapacity}{' '}
                                            pallets booked
                                        </span>
                                        <span className="capacity-free">
                                            {truck.availablePallets} free ({fillPercent}%)
                                        </span>
                                    </div>
                                    <div className="capacity-track">
                                        <div
                                            className={`capacity-fill ${
                                                fillPercent >= 90
                                                    ? 'fill-high'
                                                    : isFrozen
                                                      ? 'fill-frozen'
                                                      : 'fill-chilled'
                                            }`}
                                            style={{ width: `${fillPercent}%` }}
                                        />
                                    </div>
                                    <div className="capacity-footer">
                                        <span className="safety-check">
                                            {isSafe ? '✓ booked <= total' : '✗ OVERBOOKED'}
                                        </span>
                                        {truck.status === 'ACTIVE' && truck.availablePallets > 0 && (
                                            <button
                                                type="button"
                                                className="btn-link"
                                                onClick={() => onOpenBookingForTruck(truck.id)}
                                            >
                                                Book slots →
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {truck.activeAllocations.length > 0 && (
                                    <div className="allocations-list">
                                        {truck.activeAllocations.map((alloc) => (
                                            <span key={alloc.id} className="alloc-chip">
                                                {alloc.cargoType} · {alloc.pallets}p
                                            </span>
                                        ))}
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
