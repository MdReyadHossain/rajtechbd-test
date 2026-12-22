import React, { useEffect, useState } from 'react';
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
import styles from './ManualBookingDrawer.module.scss';

interface ManualBookingDrawerProps {
    open: boolean;
    trucks: Truck[];
    initialTruckId?: string | null;
    onClose: () => void;
}

function makeKey(): string {
    return `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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
    const [actor, setActor] = useState('OPS-DISPATCHER-UI');
    const [idempotencyKey, setIdempotencyKey] = useState(makeKey);

    const [leg1TruckId, setLeg1TruckId] = useState('');
    const [leg1Pallets, setLeg1Pallets] = useState(2);

    const [enableSplit, setEnableSplit] = useState(false);
    const [leg2TruckId, setLeg2TruckId] = useState('');
    const [leg2Pallets, setLeg2Pallets] = useState(2);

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
            setLeg2TruckId(
                secondTruck?.id ?? trucks.find((t) => t.id !== targetTruck.id)?.id ?? '',
            );
        }
        setIdempotencyKey(makeKey());
        dispatch(resetCreateBooking());
    }, [open, initialTruckId, trucks, dispatch]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!leg1TruckId) return;

        const legs = [{ truckId: leg1TruckId, pallets: Number(leg1Pallets) }];
        if (enableSplit && leg2TruckId) {
            legs.push({ truckId: leg2TruckId, pallets: Number(leg2Pallets) });
        }

        dispatch(
            createBooking({
                idempotencyKey: idempotencyKey.trim(),
                payload: {
                    cargoType: cargoType.trim(),
                    tempZone,
                    spoilageWindowMinutes: Number(spoilageWindowMinutes),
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
            subheader="Test atomic allocation, temperature guardrails, or Idempotency-Key replay"
            icon={<LocalShippingOutlinedIcon color="primary" />}
            onClose={() => onClose()}
        >
            <Box
                component="form"
                onSubmit={handleSubmit}
                className={styles.drawerBody}
                data-testid="manual-booking-drawer"
            >
                <TextField
                    size="small"
                    fullWidth
                    label="Cargo Type"
                    value={cargoType}
                    onChange={(e) => setCargoType(e.target.value)}
                    required
                />

                <Grid container spacing={1.5}>
                    <Grid item xs={7}>
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Required Temp Zone"
                            value={tempZone}
                            onChange={(e) => setTempZone(e.target.value as TempZone)}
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
                            label="Spoilage (min)"
                            inputProps={{ min: 10, max: 1440 }}
                            value={spoilageWindowMinutes}
                            onChange={(e) => setSpoilageWindowMinutes(Number(e.target.value))}
                        />
                    </Grid>
                </Grid>

                <Box>
                    <Box className={styles.keyHeaderRow}>
                        <Tooltip
                            arrow
                            title="Sent as the Idempotency-Key HTTP header. Reusing a completed key replays the cached response without double-booking pallets"
                        >
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                fontWeight={600}
                                sx={{ cursor: 'help' }}
                            >
                                Idempotency-Key Header
                            </Typography>
                        </Tooltip>
                        <Stack direction="row" spacing={1}>
                            <Button
                                size="small"
                                variant="text"
                                onClick={() => setIdempotencyKey(makeKey())}
                                sx={{ minWidth: 'auto', p: 0 }}
                            >
                                New key
                            </Button>
                            {lastKey && (
                                <Tooltip
                                    arrow
                                    title="Reuse the previous key to observe an X-Idempotent-Replay: true response"
                                >
                                    <Button
                                        size="small"
                                        variant="text"
                                        onClick={() => setIdempotencyKey(lastKey)}
                                        sx={{ minWidth: 'auto', p: 0 }}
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
                        required
                    />
                </Box>

                <TextField
                    size="small"
                    fullWidth
                    label="Actor / ERP System"
                    value={actor}
                    onChange={(e) => setActor(e.target.value)}
                    required
                />

                <Paper variant="outlined" className={styles.legCard}>
                    <Typography
                        variant="caption"
                        fontWeight={700}
                        color="primary.main"
                        sx={{ display: 'block', mb: 1.25 }}
                    >
                        LEG 1 (PRIMARY TRUCK)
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
                                inputProps={{ min: 1, max: 30 }}
                                value={leg1Pallets}
                                onChange={(e) => setLeg1Pallets(Number(e.target.value))}
                            />
                        </Grid>
                    </Grid>
                </Paper>

                <Tooltip
                    arrow
                    title="Enable a second truck leg to test all-or-nothing split-shipment atomicity. If Leg 2 fails capacity or temp check, Leg 1 rolls back cleanly"
                >
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={enableSplit}
                                onChange={(e) => setEnableSplit(e.target.checked)}
                            />
                        }
                        label="Add Leg 2 (Atomic Multi-Truck Split-Shipment)"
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
                            LEG 2 (SPLIT TRUCK)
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
                                    inputProps={{ min: 1, max: 30 }}
                                    value={leg2Pallets}
                                    onChange={(e) => setLeg2Pallets(Number(e.target.value))}
                                />
                            </Grid>
                        </Grid>
                    </Paper>
                )}

                <Tooltip
                    arrow
                    title="Locks target truck rows in ascending UUID order (SELECT ... FOR UPDATE) and commits or rolls back atomically"
                >
                    <span>
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            color="primary"
                            disabled={submitting}
                        >
                            {submitting ? 'Submitting Transaction...' : 'Confirm Atomic Booking'}
                        </Button>
                    </span>
                </Tooltip>

                {lastResult && (
                    <Alert severity={lastResult.status === 201 ? 'success' : 'error'}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <strong>HTTP {lastResult.status}</strong>
                            {lastResult.isIdempotentReplay && (
                                <Chip label="IDEMPOTENT REPLAY" size="xSmall" color="info" />
                            )}
                            {lastResult.data.rolledBack && (
                                <Chip label="ATOMIC ROLLBACK" size="xSmall" color="error" />
                            )}
                        </Stack>
                        <Typography variant="body2">{lastResult.data.message}</Typography>
                    </Alert>
                )}
            </Box>
        </DrawerWithHeader>
    );
};
