import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    DrawerWithHeader,
    FormControlLabel,
    Grid,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import {
    selectCreateBookingLoading,
    selectCreateBookingResult,
    selectLastBookingIdempotencyKey,
} from '../state/features/bookings/bookings.selector';
import {
    createBooking,
    resetCreateBooking,
} from '../state/features/bookings/bookings.slice';
import { TempZone, Truck } from '../types/coldchain.types';
import { formatReasonBadge, sanitizeMessageText } from '../utils/uiFormatters';
import styles from './ManualBookingDrawer.module.scss';

interface ManualBookingDrawerProps {
    open: boolean;
    trucks: Truck[];
    initialTruckId?: string | null;
    onClose: () => void;
}

function makeKey(): string {
    return `booking-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const ManualBookingDrawer: React.FC<ManualBookingDrawerProps> = ({
    open,
    trucks,
    initialTruckId,
    onClose,
}) => {
    const dispatch = useDispatch();
    const submitting = useSelector(selectCreateBookingLoading);
    const lastResult = useSelector(selectCreateBookingResult);
    const lastKey = useSelector(selectLastBookingIdempotencyKey);

    const [cargoType, setCargoType] = useState('Biologics Cold Batch');
    const [tempZone, setTempZone] = useState<TempZone>('FROZEN_MINUS_20');
    const [spoilageWindowMinutes, setSpoilageWindowMinutes] = useState(45);
    const [actor, setActor] = useState('Operations Dispatcher');
    const [idempotencyKey, setIdempotencyKey] = useState(makeKey);

    const [leg1TruckId, setLeg1TruckId] = useState('');
    const [leg1Pallets, setLeg1Pallets] = useState(2);

    const [enableSplit, setEnableSplit] = useState(false);
    const [leg2TruckId, setLeg2TruckId] = useState('');
    const [leg2Pallets, setLeg2Pallets] = useState(2);
    const [validationError, setValidationError] = useState<string | null>(null);
    const initializedForOpenRef = useRef(false);

    useEffect(() => {
        if (!open) {
            initializedForOpenRef.current = false;
            return;
        }
        if (initializedForOpenRef.current || trucks.length === 0) {
            return;
        }
        initializedForOpenRef.current = true;
        setValidationError(null);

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
            setLeg2TruckId(
                secondTruck?.id ?? trucks.find((t) => t.id !== targetTruck.id)?.id ?? '',
            );
        }
        setIdempotencyKey(makeKey());
        dispatch(resetCreateBooking());
    }, [open, initialTruckId, trucks, dispatch]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setValidationError(null);

        if (!cargoType.trim() || cargoType.trim().length < 2) {
            setValidationError('Enter a cargo description of at least 2 characters.');
            return;
        }
        if (!idempotencyKey.trim()) {
            setValidationError('Provide a request protection key before submitting.');
            return;
        }
        if (!actor.trim() || actor.trim().length < 2) {
            setValidationError('Enter the requester name (at least 2 characters).');
            return;
        }
        const parsedWindow = Number(spoilageWindowMinutes);
        if (!Number.isInteger(parsedWindow) || parsedWindow < 10 || parsedWindow > 1440) {
            setValidationError('Spoilage window must be a whole number between 10 and 1440 minutes.');
            return;
        }
        const parsedLeg1 = Number(leg1Pallets);
        if (!leg1TruckId || !Number.isInteger(parsedLeg1) || parsedLeg1 < 1) {
            setValidationError('Primary truck leg must request at least 1 whole pallet.');
            return;
        }
        const parsedLeg2 = Number(leg2Pallets);
        if (enableSplit && (!leg2TruckId || !Number.isInteger(parsedLeg2) || parsedLeg2 < 1)) {
            setValidationError('Secondary split truck leg must request at least 1 whole pallet.');
            return;
        }

        const legs = [{ truckId: leg1TruckId, pallets: parsedLeg1 }];
        if (enableSplit && leg2TruckId) {
            legs.push({ truckId: leg2TruckId, pallets: parsedLeg2 });
        }

        dispatch(
            createBooking({
                idempotencyKey: idempotencyKey.trim(),
                payload: {
                    cargoType: cargoType.trim(),
                    tempZone,
                    spoilageWindowMinutes: parsedWindow,
                    actor: actor.trim(),
                    legs,
                },
            }),
        );
    };

    return (
        <DrawerWithHeader
            open={open}
            anchor="right"
            width={480}
            header="Manual Single / Split-Shipment Booking"
            subheader="Reserve single-truck or multi-truck split pallet capacity with duplicate-request protection"
            icon={<LocalShippingOutlinedIcon color="primary" />}
            onClose={() => onClose()}
        >
            <Box
                component="form"
                noValidate
                onSubmit={handleSubmit}
                className={styles.drawerBody}
                data-testid="manual-booking-drawer"
            >
                <TextField
                    size="small"
                    fullWidth
                    label="Cargo Description"
                    value={cargoType}
                    onChange={(e) => setCargoType(e.target.value)}
                    inputProps={{ 'data-testid': 'drawer-cargo-input' }}
                    required
                />

                <Grid container spacing={1.5}>
                    <Grid item xs={7}>
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Required Temperature Zone"
                            value={tempZone}
                            onChange={(e) => setTempZone(e.target.value as TempZone)}
                            inputProps={{ 'data-testid': 'drawer-temp-zone-select' }}
                        >
                            <MenuItem value="FROZEN_MINUS_20">-20°C Frozen</MenuItem>
                            <MenuItem value="CHILLED_2_TO_8">2–8°C Chilled</MenuItem>
                        </TextField>
                    </Grid>
                    <Grid item xs={5}>
                        <TextField
                            type="number"
                            size="small"
                            fullWidth
                            label="Spoilage Window (min)"
                            inputProps={{ min: 10, max: 1440, 'data-testid': 'drawer-spoilage-input' }}
                            value={spoilageWindowMinutes}
                            onChange={(e) => setSpoilageWindowMinutes(Number(e.target.value))}
                        />
                    </Grid>
                </Grid>

                <Box>
                    <Box className={styles.keyHeaderRow}>
                        <Tooltip
                            arrow
                            title="Unique request protection key. Reusing a completed key safely returns the original confirmation without deducting pallets twice"
                        >
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                fontWeight={600}
                                sx={{ cursor: 'help' }}
                            >
                                Request Protection Key
                            </Typography>
                        </Tooltip>
                        <Stack direction="row" spacing={1}>
                            <Button
                                size="small"
                                variant="text"
                                onClick={() => setIdempotencyKey(makeKey())}
                                sx={{ minWidth: 'auto', p: 0 }}
                                data-testid="btn-drawer-new-key"
                            >
                                New key
                            </Button>
                            {lastKey && (
                                <Tooltip
                                    arrow
                                    title="Reuse the previous protection key to verify duplicate-request replay without double-booking"
                                >
                                    <Button
                                        size="small"
                                        variant="text"
                                        onClick={() => setIdempotencyKey(lastKey)}
                                        sx={{ minWidth: 'auto', p: 0 }}
                                        data-testid="btn-drawer-reuse-key"
                                    >
                                        Reuse last key
                                    </Button>
                                </Tooltip>
                            )}
                        </Stack>
                    </Box>
                    <TextField
                        size="small"
                        fullWidth
                        value={idempotencyKey}
                        onChange={(e) => setIdempotencyKey(e.target.value)}
                        inputProps={{ 'data-testid': 'drawer-key-input' }}
                        required
                    />
                </Box>

                <TextField
                    size="small"
                    fullWidth
                    label="Requested By"
                    value={actor}
                    onChange={(e) => setActor(e.target.value)}
                    inputProps={{ 'data-testid': 'drawer-actor-input' }}
                    required
                />

                <Paper variant="outlined" className={styles.legCard}>
                    <Typography
                        variant="caption"
                        fontWeight={700}
                        color="primary.main"
                        sx={{ display: 'block', mb: 1.25 }}
                    >
                        Primary Truck (Leg 1)
                    </Typography>
                    <Grid container spacing={1.5}>
                        <Grid item xs={8}>
                            <TextField
                                select
                                size="small"
                                fullWidth
                                label="Truck"
                                value={leg1TruckId}
                                onChange={(e) => setLeg1TruckId(e.target.value)}
                                inputProps={{ 'data-testid': 'drawer-leg1-truck-select' }}
                            >
                                {trucks.map((t) => (
                                    <MenuItem key={t.id} value={t.id}>
                                        {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2–8°C'} ·{' '}
                                        {t.availablePallets}/{t.totalCapacity} free)
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid>
                        <Grid item xs={4}>
                            <TextField
                                type="number"
                                size="small"
                                fullWidth
                                label="Pallets"
                                inputProps={{ min: 1, max: 30, 'data-testid': 'drawer-leg1-pallets-input' }}
                                value={leg1Pallets}
                                onChange={(e) => setLeg1Pallets(Number(e.target.value))}
                            />
                        </Grid>
                    </Grid>
                </Paper>

                <Tooltip
                    arrow
                    title="Enable a second truck leg to verify all-or-nothing split-shipment atomicity. If Leg 2 fails capacity or temperature validation, Leg 1 rolls back cleanly"
                >
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={enableSplit}
                                onChange={(e) => setEnableSplit(e.target.checked)}
                                inputProps={
                                    {
                                        'data-testid': 'drawer-enable-split-checkbox',
                                    } as React.InputHTMLAttributes<HTMLInputElement>
                                }
                            />
                        }
                        label="Add Second Truck (Atomic Multi-Truck Split)"
                    />
                </Tooltip>

                {enableSplit && (
                    <Paper variant="outlined" className={styles.legCard}>
                        <Typography
                            variant="caption"
                            fontWeight={700}
                            color="primary.main"
                            sx={{ display: 'block', mb: 1.25 }}
                        >
                            Secondary Truck (Split Leg 2)
                        </Typography>
                        <Grid container spacing={1.5}>
                            <Grid item xs={8}>
                                <TextField
                                    select
                                    size="small"
                                    fullWidth
                                    label="Truck"
                                    value={leg2TruckId}
                                    onChange={(e) => setLeg2TruckId(e.target.value)}
                                    inputProps={{ 'data-testid': 'drawer-leg2-truck-select' }}
                                >
                                    {trucks.map((t) => (
                                        <MenuItem key={t.id} value={t.id}>
                                            {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2–8°C'} ·{' '}
                                            {t.availablePallets}/{t.totalCapacity} free)
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>
                            <Grid item xs={4}>
                                <TextField
                                    type="number"
                                    size="small"
                                    fullWidth
                                    label="Pallets"
                                    inputProps={{ min: 1, max: 30, 'data-testid': 'drawer-leg2-pallets-input' }}
                                    value={leg2Pallets}
                                    onChange={(e) => setLeg2Pallets(Number(e.target.value))}
                                />
                            </Grid>
                        </Grid>
                    </Paper>
                )}

                <Stack direction="row" spacing={1.25}>
                    <Tooltip
                        arrow
                        title="Locks target truck compartments in deterministic order and confirms or rolls back all legs together"
                    >
                        <span style={{ flex: 1 }}>
                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                color="primary"
                                disabled={submitting}
                                data-testid="btn-confirm-booking"
                            >
                                {submitting ? 'Submitting Reservation...' : 'Confirm Atomic Booking'}
                            </Button>
                        </span>
                    </Tooltip>
                    <Button
                        type="button"
                        variant="outlined"
                        color="inherit"
                        onClick={onClose}
                        data-testid="btn-close-booking-drawer"
                    >
                        Close
                    </Button>
                </Stack>

                {validationError && (
                    <Alert severity="warning" data-testid="drawer-validation-alert">
                        {validationError}
                    </Alert>
                )}

                {lastResult && (
                    <Alert
                        severity={lastResult.status === 201 ? 'success' : 'error'}
                        data-testid="drawer-booking-result"
                    >
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <strong>
                                {lastResult.status === 201
                                    ? lastResult.isIdempotentReplay
                                        ? 'Duplicate Request Replayed'
                                        : 'Booking Confirmed'
                                    : 'Booking Rejected'}
                            </strong>
                            {lastResult.isIdempotentReplay && (
                                <Chip label="Safe Replay" size="xSmall" color="info" />
                            )}
                            {lastResult.data.rolledBack && (
                                <Chip label="Atomic Rollback" size="xSmall" color="error" />
                            )}
                            {!lastResult.data.rolledBack && lastResult.data.reasonCode && (
                                <Chip
                                    label={formatReasonBadge(lastResult.data.reasonCode)}
                                    size="xSmall"
                                    color="error"
                                />
                            )}
                        </Stack>
                        <Typography variant="body2">
                            {sanitizeMessageText(lastResult.data.message)}
                        </Typography>
                    </Alert>
                )}
            </Box>
        </DrawerWithHeader>
    );
};
