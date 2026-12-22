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
                                ColdChain Ops Console
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Real-Time B2B Cold-Chain Cargo Capacity &amp; Emergency Re-allocation
                            </Typography>
                        </Box>
                    </Box>

                    <Box className={styles.actionsGroup}>
                        <Tooltip
                            arrow
                            title="Live Server-Sent Events (SSE) stream from /api/events/stream for instant capacity, incident, and audit updates"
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
                            title="Manually create a single-truck or atomic 2-truck split-shipment booking with a custom or reused Idempotency-Key"
                        >
                            <Button
                                variant="contained"
                                color="primary"
                                size="small"
                                startIcon={<AddIcon />}
                                onClick={onOpenBookingDrawer}
                            >
                                Manual Split-Booking
                            </Button>
                        </Tooltip>

                        <Tooltip
                            arrow
                            title="Truncates all tables and re-seeds 4 hubs, 8 active trucks, and 3 pre-booked shipments via POST /api/admin/reset"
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
                            title="Refrigerated trucks currently in ACTIVE status and eligible to accept bookings or rescue transfers"
                        >
                            <Paper variant="outlined" className={styles.kpiCard}>
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                    ACTIVE TRUCKS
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
                            title="Total open pallet slots across ACTIVE -20°C Frozen trucks"
                        >
                            <Paper variant="outlined" className={styles.kpiCard}>
                                <Typography variant="caption" color="info.main" fontWeight={600}>
                                    FROZEN (-20°C) FREE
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
                            title="Total open pallet slots across ACTIVE 2–8°C Chilled trucks"
                        >
                            <Paper variant="outlined" className={styles.kpiCard}>
                                <Typography variant="caption" color="primary.main" fontWeight={600}>
                                    CHILLED (2–8°C) FREE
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
                            title="Open mid-route cooling-failure incidents awaiting dispatcher rescue plan approval"
                        >
                            <Paper
                                variant="outlined"
                                className={`${styles.kpiCard} ${openEmergencies > 0 ? styles.kpiCardAlert : ''}`}
                            >
                                <Typography
                                    variant="caption"
                                    color={openEmergencies > 0 ? 'error.main' : 'text.secondary'}
                                    fontWeight={600}
                                >
                                    OPEN EMERGENCIES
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
                            title="Total immutable append-only audit log entries recorded in PostgreSQL (including rolled-back conflicts)"
                        >
                            <Paper variant="outlined" className={styles.kpiCard}>
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                    AUDIT EVENTS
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
