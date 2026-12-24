import React from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ThermostatOutlinedIcon from '@mui/icons-material/ThermostatOutlined';
import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Grid,
    LinearProgress,
    Paper,
    Stack,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import { Truck } from '../types/coldchain.types';
import { formatTempZone, formatTruckStatus } from '../utils/uiFormatters';
import styles from './FleetCapacityGrid.module.scss';

interface FleetCapacityGridProps {
    trucks: Truck[];
    loading: boolean;
    onOpenBookingForTruck: (truckId: string) => void;
}

function getStatusColor(status: Truck['status']): 'success' | 'error' | 'warning' | 'default' {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'COOLING_FAILURE':
            return 'error';
        case 'RESCUE_IN_PROGRESS':
            return 'warning';
        default:
            return 'default';
    }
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
        <Paper
            variant="outlined"
            sx={{ p: 2.5 }}
            className={styles.panelPaper}
            data-testid="fleet-capacity-panel"
        >
            <Box className={styles.panelHeader}>
                <Box>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                        Live Fleet &amp; Pallet Capacity
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Real-time compartment availability with transactional overbooking protection
                    </Typography>
                </Box>

                <Tooltip
                    arrow
                    title="Continuous fleet safety check confirming booked pallets never exceed compartment capacity on any truck"
                >
                    <Chip
                        size="small"
                        variant="tonal"
                        color={anyOversold ? 'error' : 'success'}
                        icon={<CheckCircleOutlineIcon />}
                        label={anyOversold ? 'Capacity Violation' : 'Oversold: 0'}
                        data-testid="fleet-oversold-chip"
                    />
                </Tooltip>
            </Box>

            {loading && trucks.length === 0 ? (
                <Box sx={{ py: 5, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                        Loading live fleet inventory...
                    </Typography>
                </Box>
            ) : (
                <Grid container spacing={2} data-testid="fleet-grid">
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
                            <Grid item xs={12} md={6} key={truck.id}>
                                <Card
                                    variant="outlined"
                                    className={`${styles.truckCard} ${isCoolingFailure ? styles.truckCardAlert : ''}`}
                                    data-testid={`truck-card-${truck.code}`}
                                >
                                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                        <Box className={styles.truckTop}>
                                            <Box>
                                                <Box className={styles.truckCodeRow}>
                                                    <LocalShippingOutlinedIcon
                                                        fontSize="small"
                                                        color={isCoolingFailure ? 'error' : 'action'}
                                                    />
                                                    <Typography variant="subtitle2" fontWeight={700}>
                                                        {truck.code}
                                                    </Typography>
                                                    <Tooltip
                                                        arrow
                                                        title={
                                                            isFrozen
                                                                ? 'Strict -20°C Frozen compartment (incompatible with Chilled cargo)'
                                                                : 'Strict 2–8°C Chilled compartment (incompatible with Frozen cargo)'
                                                        }
                                                    >
                                                        <Chip
                                                            size="xSmall"
                                                            variant="tonal"
                                                            color={isFrozen ? 'info' : 'primary'}
                                                            label={formatTempZone(truck.tempZone)}
                                                        />
                                                    </Tooltip>
                                                </Box>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{ display: 'block', mt: 0.5 }}
                                                >
                                                    Route: {truck.originHub?.code ?? 'Origin'} →{' '}
                                                    {truck.destinationHub?.code ?? 'Destination'}
                                                </Typography>
                                            </Box>

                                            <Box className={styles.truckStatusCol}>
                                                <Chip
                                                    size="xSmall"
                                                    variant="tonal"
                                                    color={getStatusColor(truck.status)}
                                                    label={formatTruckStatus(truck.status)}
                                                    data-testid={`truck-status-${truck.code}`}
                                                />
                                                <Tooltip arrow title="Latest reported cargo compartment temperature">
                                                    <Stack direction="row" alignItems="center" spacing={0.25}>
                                                        <ThermostatOutlinedIcon
                                                            sx={{ fontSize: 14 }}
                                                            color={isCoolingFailure ? 'error' : 'action'}
                                                        />
                                                        <Typography
                                                            variant="caption"
                                                            fontWeight={600}
                                                            color={isCoolingFailure ? 'error.main' : 'text.secondary'}
                                                        >
                                                            {truck.currentTempC.toFixed(1)}°C
                                                        </Typography>
                                                    </Stack>
                                                </Tooltip>
                                            </Box>
                                        </Box>

                                        <Box sx={{ mt: 2 }}>
                                            <Box className={styles.capacityRow}>
                                                <Typography variant="caption" color="text.primary">
                                                    <strong>{truck.bookedPallets}</strong> / {truck.totalCapacity}{' '}
                                                    pallets booked
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {truck.availablePallets} free ({fillPercent}%)
                                                </Typography>
                                            </Box>

                                            <LinearProgress
                                                variant="determinate"
                                                value={fillPercent}
                                                color={
                                                    fillPercent >= 90
                                                        ? 'warning'
                                                        : isFrozen
                                                          ? 'info'
                                                          : 'primary'
                                                }
                                                sx={{ height: 7, borderRadius: 4 }}
                                            />

                                            <Box className={styles.capacityFooter}>
                                                <Tooltip
                                                    arrow
                                                    title="Enforced by transactional row locking and database capacity boundaries"
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        fontWeight={600}
                                                        color={isSafe ? 'success.main' : 'error.main'}
                                                    >
                                                        {isSafe ? '✓ Within Capacity' : '✗ Overbooked'}
                                                    </Typography>
                                                </Tooltip>

                                                {truck.status === 'ACTIVE' && truck.availablePallets > 0 && (
                                                    <Tooltip
                                                        arrow
                                                        title={`Open manual single or split booking drawer pre-selected with ${truck.code}`}
                                                    >
                                                        <Button
                                                            size="small"
                                                            variant="text"
                                                            color="primary"
                                                            onClick={() => onOpenBookingForTruck(truck.id)}
                                                            sx={{ minWidth: 'auto', py: 0, px: 0.75 }}
                                                            data-testid={`btn-book-truck-${truck.code}`}
                                                        >
                                                            Book slots
                                                        </Button>
                                                    </Tooltip>
                                                )}
                                            </Box>
                                        </Box>

                                        {truck.activeAllocations.length > 0 && (
                                            <Box className={styles.allocationsRow}>
                                                {truck.activeAllocations.map((alloc) => (
                                                    <Tooltip
                                                        key={alloc.id}
                                                        arrow
                                                        title={`Shipment ${alloc.referenceCode} · Spoilage window: ${alloc.spoilageWindowMinutes} min`}
                                                    >
                                                        <Chip
                                                            size="xSmall"
                                                            variant="outlined"
                                                            label={`${alloc.cargoType} · ${alloc.pallets} pallets`}
                                                        />
                                                    </Tooltip>
                                                ))}
                                            </Box>
                                        )}
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                </Grid>
            )}
        </Paper>
    );
};
