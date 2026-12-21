import React, { useEffect, useState } from 'react';
import { createBooking } from '../services/api/coldchain.api';
import {
    ApiCallResult,
    BookingResponseBody,
    TempZone,
    Truck,
} from '../types/coldchain.types';

interface ManualBookingDrawerProps {
    open: boolean;
    trucks: Truck[];
    initialTruckId?: string | null;
    onClose: () => void;
    onCompleted: (result: ApiCallResult<BookingResponseBody>) => void;
}

function makeKey(): string {
    return `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const ManualBookingDrawer: React.FC<ManualBookingDrawerProps> = ({
    open,
    trucks,
    initialTruckId,
    onClose,
    onCompleted,
}) => {
    const [cargoType, setCargoType] = useState('Biologics Cold Batch');
    const [tempZone, setTempZone] = useState<TempZone>('FROZEN_MINUS_20');
    const [spoilageWindowMinutes, setSpoilageWindowMinutes] = useState(45);
    const [actor, setActor] = useState('OPS-DISPATCHER-UI');
    const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
    const [lastKey, setLastKey] = useState<string | null>(null);

    const [leg1TruckId, setLeg1TruckId] = useState('');
    const [leg1Pallets, setLeg1Pallets] = useState(2);

    const [enableSplit, setEnableSplit] = useState(false);
    const [leg2TruckId, setLeg2TruckId] = useState('');
    const [leg2Pallets, setLeg2Pallets] = useState(2);

    const [submitting, setSubmitting] = useState(false);
    const [lastResult, setLastResult] =
        useState<ApiCallResult<BookingResponseBody> | null>(null);

    useEffect(() => {
        if (!open || trucks.length === 0) return;

        const targetTruck =
            (initialTruckId && trucks.find((t) => t.id === initialTruckId)) ||
            trucks.find((t) => t.status === 'ACTIVE' && t.availablePallets > 0) ||
            trucks[0];

        if (targetTruck) {
            setLeg1TruckId(targetTruck.id);
            setTempZone(targetTruck.tempZone);
            const secondTruck = trucks.find(
                (t) => t.id !== targetTruck.id && t.tempZone === targetTruck.tempZone,
            );
            setLeg2TruckId(secondTruck?.id ?? trucks.find((t) => t.id !== targetTruck.id)?.id ?? '');
        }
        setIdempotencyKey(makeKey());
        setLastResult(null);
    }, [open, initialTruckId, trucks]);

    if (!open) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!leg1TruckId) return;

        setSubmitting(true);
        try {
            const legs = [{ truckId: leg1TruckId, pallets: Number(leg1Pallets) }];
            if (enableSplit && leg2TruckId) {
                legs.push({ truckId: leg2TruckId, pallets: Number(leg2Pallets) });
            }

            const result = await createBooking(idempotencyKey, {
                cargoType,
                tempZone,
                spoilageWindowMinutes: Number(spoilageWindowMinutes),
                actor,
                legs,
            });

            setLastKey(idempotencyKey);
            setLastResult(result);
            onCompleted(result);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="drawer-backdrop" onClick={onClose}>
            <aside
                className="drawer-panel"
                onClick={(e) => e.stopPropagation()}
                data-testid="manual-booking-drawer"
            >
                <div className="drawer-header">
                    <div>
                        <h3>Manual Single / Split-Shipment Booking</h3>
                        <p className="panel-desc">
                            Test atomic 1-truck or 2-truck split allocation, temp-zone guardrails, or key replay
                        </p>
                    </div>
                    <button type="button" className="btn-close" onClick={onClose}>
                        ✕
                    </button>
                </div>

                <form className="drawer-form" onSubmit={handleSubmit}>
                    <label className="form-field">
                        <span>Cargo Type</span>
                        <input
                            type="text"
                            value={cargoType}
                            onChange={(e) => setCargoType(e.target.value)}
                            required
                        />
                    </label>

                    <div className="form-row">
                        <label className="form-field">
                            <span>Required Temp Zone</span>
                            <select
                                value={tempZone}
                                onChange={(e) => setTempZone(e.target.value as TempZone)}
                            >
                                <option value="FROZEN_MINUS_20">-20°C Frozen</option>
                                <option value="CHILLED_2_TO_8">2–8°C Chilled</option>
                            </select>
                        </label>

                        <label className="form-field">
                            <span>Spoilage Window (min)</span>
                            <input
                                type="number"
                                min={10}
                                max={1440}
                                value={spoilageWindowMinutes}
                                onChange={(e) => setSpoilageWindowMinutes(Number(e.target.value))}
                            />
                        </label>
                    </div>

                    <div className="form-field">
                        <div className="field-label-row">
                            <span>Idempotency-Key</span>
                            <div className="inline-actions">
                                <button
                                    type="button"
                                    className="btn-link"
                                    onClick={() => setIdempotencyKey(makeKey())}
                                >
                                    New key
                                </button>
                                {lastKey && (
                                    <button
                                        type="button"
                                        className="btn-link"
                                        onClick={() => setIdempotencyKey(lastKey)}
                                    >
                                        Reuse last key
                                    </button>
                                )}
                            </div>
                        </div>
                        <input
                            type="text"
                            value={idempotencyKey}
                            onChange={(e) => setIdempotencyKey(e.target.value)}
                            required
                        />
                    </div>

                    <label className="form-field">
                        <span>Actor / ERP System</span>
                        <input
                            type="text"
                            value={actor}
                            onChange={(e) => setActor(e.target.value)}
                            required
                        />
                    </label>

                    <div className="leg-box">
                        <div className="leg-title">Leg 1 (Primary Truck)</div>
                        <div className="form-row">
                            <label className="form-field">
                                <span>Truck</span>
                                <select
                                    value={leg1TruckId}
                                    onChange={(e) => setLeg1TruckId(e.target.value)}
                                >
                                    {trucks.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2-8°C'} ·{' '}
                                            {t.availablePallets}/{t.totalCapacity} free · {t.status})
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="form-field form-field-sm">
                                <span>Pallets</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    value={leg1Pallets}
                                    onChange={(e) => setLeg1Pallets(Number(e.target.value))}
                                />
                            </label>
                        </div>
                    </div>

                    <label className="checkbox-row">
                        <input
                            type="checkbox"
                            checked={enableSplit}
                            onChange={(e) => setEnableSplit(e.target.checked)}
                        />
                        <span>Add Leg 2 (Atomic Multi-Truck Split-Shipment)</span>
                    </label>

                    {enableSplit && (
                        <div className="leg-box">
                            <div className="leg-title">Leg 2 (Split Truck)</div>
                            <div className="form-row">
                                <label className="form-field">
                                    <span>Truck</span>
                                    <select
                                        value={leg2TruckId}
                                        onChange={(e) => setLeg2TruckId(e.target.value)}
                                    >
                                        {trucks.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2-8°C'} ·{' '}
                                                {t.availablePallets}/{t.totalCapacity} free · {t.status})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="form-field form-field-sm">
                                    <span>Pallets</span>
                                    <input
                                        type="number"
                                        min={1}
                                        max={30}
                                        value={leg2Pallets}
                                        onChange={(e) => setLeg2Pallets(Number(e.target.value))}
                                    />
                                </label>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary btn-full"
                        disabled={submitting}
                    >
                        {submitting ? 'Submitting Transaction...' : 'Confirm Atomic Booking'}
                    </button>
                </form>

                {lastResult && (
                    <div
                        className={`drawer-result ${
                            lastResult.status === 201 ? 'result-ok' : 'result-err'
                        }`}
                    >
                        <div className="result-header">
                            <strong>HTTP {lastResult.status}</strong>
                            {lastResult.isIdempotentReplay && (
                                <span className="badge-replay">IDEMPOTENT REPLAY</span>
                            )}
                            {lastResult.data.rolledBack && (
                                <span className="badge-rollback">ATOMIC ROLLBACK</span>
                            )}
                        </div>
                        <p>{lastResult.data.message}</p>
                    </div>
                )}
            </aside>
        </div>
    );
};
