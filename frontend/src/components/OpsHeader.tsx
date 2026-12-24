import React from 'react';
import AddIcon from '@mui/icons-material/Add';
import AcUnitOutlinedIcon from '@mui/icons-material/AcUnitOutlined';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import {
    Box,
    Button,
    Chip,
    Grid,
    Paper,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import { SseConnectionState } from '../hooks/useSseStream';
import styles from './OpsHeader.module.scss';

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
              ? 'Connecting...'
              : 'Reconnecting...';

    const sseColor =
        connectionState === 'connected'
            ? 'success'
            : connectionState === 'connecting'
              ? 'info'
              : 'error';

    return (
        <Box component="header">
            <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#ffffff' }} className={styles.headerPaper}>
                <Box className={styles.headerTop}>
                    <Box className={styles.brandGroup}>
                        <Box className={styles.brandIconBox}>
                            <AcUnitOutlinedIcon fontSize="small" />
                        </Box>
                        <Box>
                            <Typography variant="h6" component="h1" fontWeight={700} color="text.primary">
                                Cold-Chain Operations Console
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Real-Time B2B Cold-Chain Cargo Capacity &amp; Emergency Re-allocation
                            </Typography>
                        </Box>
                    </Box>

                    <Box className={styles.actionsGroup}>
                        <Tooltip
                            arrow
                            title="Real-time live operations feed for automatic fleet capacity, emergency incident, and audit updates"
                        >
                            <Chip
                                data-testid="sse-status"
                                size="small"
                                variant="tonal"
                                color={sseColor}
                                icon={<FiberManualRecordIcon sx={{ fontSize: '10px !important' }} />}
                                label={sseLabel}
                            />
                        </Tooltip>

                        <Tooltip
                            arrow
                            title="Create a single-truck or multi-truck split pallet booking with duplicate-request protection"
                        >
                            <Button
                                variant="contained"
                                color="primary"
                                size="small"
                                startIcon={<AddIcon />}
                                onClick={onOpenBookingDrawer}
                                data-testid="btn-open-manual-booking"
                            >
                                Manual Split-Booking
                            </Button>
                        </Tooltip>

                        <Tooltip
                            arrow
                            title="Restore the initial 4 regional hubs, 8 refrigerated trucks, and 3 pre-booked shipments"
                        >
                            <span>
                                <Button
                                    variant="outlined"
                                    color="inherit"
                                    size="small"
                                    startIcon={<RestartAltIcon />}
                                    onClick={onResetSeedData}
                                    disabled={isResetting}
                                    data-testid="btn-reset-seed"
                                >
                                    {isResetting ? 'Resetting...' : 'Reset Seed Data'}
                                </Button>
                            </span>
                        </Tooltip>
                    </Box>
                </Box>

                <Grid container spacing={2} sx={{ mt: 1.5 }}>
                    <Grid item xs={6} sm={4} md={2.4}>
                        <Tooltip
                            arrow
                            title="Refrigerated trucks currently active on route and ready to accept pallet bookings or rescue transfers"
                        >
                            <Paper variant="outlined" className={styles.kpiCard} data-testid="kpi-active-trucks">
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                    Active Trucks
                                </Typography>
                                <Box className={styles.kpiValueRow}>
                                    <Typography variant="h5" fontWeight={700} color="text.primary">
                                        {activeTrucks}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        / {totalTrucks}
                                    </Typography>
                                </Box>
                            </Paper>
                        </Tooltip>
                    </Grid>

                    <Grid item xs={6} sm={4} md={2.4}>
                        <Tooltip
                            arrow
                            title="Total open pallet slots across active -20°C Frozen fleet compartments"
                        >
                            <Paper variant="outlined" className={styles.kpiCard} data-testid="kpi-frozen-free">
                                <Typography variant="caption" color="info.main" fontWeight={600}>
                                    Frozen (-20°C) Free
                                </Typography>
                                <Box className={styles.kpiValueRow}>
                                    <Typography variant="h5" fontWeight={700} color="text.primary">
                                        {availableFrozenSlots}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        pallets
                                    </Typography>
                                </Box>
                            </Paper>
                        </Tooltip>
                    </Grid>

                    <Grid item xs={6} sm={4} md={2.4}>
                        <Tooltip
                            arrow
                            title="Total open pallet slots across active 2–8°C Chilled fleet compartments"
                        >
                            <Paper variant="outlined" className={styles.kpiCard} data-testid="kpi-chilled-free">
                                <Typography variant="caption" color="primary.main" fontWeight={600}>
                                    Chilled (2–8°C) Free
                                </Typography>
                                <Box className={styles.kpiValueRow}>
                                    <Typography variant="h5" fontWeight={700} color="text.primary">
                                        {availableChilledSlots}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        pallets
                                    </Typography>
                                </Box>
                            </Paper>
                        </Tooltip>
                    </Grid>

                    <Grid item xs={6} sm={6} md={2.4}>
                        <Tooltip
                            arrow
                            title="Open mid-route cooling-failure emergencies awaiting dispatcher rescue approval"
                        >
                            <Paper
                                variant="outlined"
                                className={`${styles.kpiCard} ${openEmergencies > 0 ? styles.kpiCardAlert : ''}`}
                                data-testid="kpi-open-emergencies"
                            >
                                <Typography
                                    variant="caption"
                                    color={openEmergencies > 0 ? 'error.main' : 'text.secondary'}
                                    fontWeight={600}
                                >
                                    Open Emergencies
                                </Typography>
                                <Box className={styles.kpiValueRow}>
                                    <Typography
                                        variant="h5"
                                        fontWeight={700}
                                        color={openEmergencies > 0 ? 'error.main' : 'text.primary'}
                                    >
                                        {openEmergencies}
                                    </Typography>
                                </Box>
                            </Paper>
                        </Tooltip>
                    </Grid>

                    <Grid item xs={12} sm={6} md={2.4}>
                        <Tooltip
                            arrow
                            title="Total permanent operational audit records, including rolled-back bookings and prevented conflicting overrides"
                        >
                            <Paper variant="outlined" className={styles.kpiCard} data-testid="kpi-audit-events">
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                    Audit Events
                                </Typography>
                                <Box className={styles.kpiValueRow}>
                                    <Typography variant="h5" fontWeight={700} color="text.primary">
                                        {totalAudits}
                                    </Typography>
                                </Box>
                            </Paper>
                        </Tooltip>
                    </Grid>
                </Grid>
            </Paper>
        </Box>
    );
};
