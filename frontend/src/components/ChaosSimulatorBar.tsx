import React from 'react';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RepeatOutlinedIcon from '@mui/icons-material/RepeatOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import {
    Box,
    Button,
    Chip,
    Grid,
    MenuItem,
    Paper,
    TextField,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import {
    CoolingIncident,
    FlashSurgeSummary,
    OverrideRaceSummary,
    RetryStormSummary,
    Truck,
} from '../types/coldchain.types';
import { formatActorLabel, sanitizeMessageText } from '../utils/uiFormatters';
import styles from './ChaosSimulatorBar.module.scss';

interface ChaosSimulatorBarProps {
    trucks: Truck[];
    openIncident: CoolingIncident | null;
    selectedFailureTruckId: string;
    onSelectFailureTruckId: (truckId: string) => void;
    runningScenario: number | null;
    isResetting?: boolean;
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
    isResetting = false,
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
        <Paper
            variant="outlined"
            sx={{ p: 2.5 }}
            className={styles.bannerPaper}
            data-testid="chaos-simulator-bar"
        >
            <Box className={styles.sectionHeader}>
                <Box className={styles.titleRow}>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                        Scenario &amp; Concurrency Simulators
                    </Typography>
                    <Tooltip
                        arrow
                        title="Run each scenario with one click to verify capacity locking, duplicate-request protection, local AI rescue triage, and concurrent dispatcher conflict prevention"
                    >
                        <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                    </Tooltip>
                </Box>
                <Typography variant="caption" color="text.secondary">
                    Hover any control or badge for operational details
                </Typography>
            </Box>

            <Grid container spacing={2}>
                {/* Scenario 1 */}
                <Grid item xs={12} sm={6} lg={3}>
                    <Paper variant="outlined" className={styles.simCard}>
                        <Box className={styles.simCardTop}>
                            <Box className={styles.simHeaderRow}>
                                <Chip label="Scenario 1" size="small" variant="tonal" color="primary" />
                                <Tooltip
                                    arrow
                                    title="Submits 50 simultaneous single-truck and reverse-ordered split bookings to prove zero overbooking and zero deadlocks under surge demand"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                Flash-Surge &amp; Split-Booking
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                50 concurrent single &amp; multi-truck split orders against tight capacity.
                            </Typography>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title="Dispatches 50 simultaneous pallet reservations mixing single-truck and two-truck split shipments"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        color="primary"
                                        startIcon={<BoltOutlinedIcon />}
                                        onClick={onRunFlashSurge}
                                        disabled={isResetting || runningScenario !== null || activeTrucks.length < 2}
                                        data-testid="btn-sim-1"
                                    >
                                        {runningScenario === 1 ? 'Firing 50 Requests...' : 'Run 50-Req Flash Surge'}
                                    </Button>
                                </span>
                            </Tooltip>

                            {flashSurgeResult && (
                                <Box
                                    className={`${styles.resultBox} ${styles.resultSuccess}`}
                                    sx={{ mt: 1.25 }}
                                    data-testid="sim-1-result"
                                >
                                    Confirmed: <strong>{flashSurgeResult.confirmed}</strong> | Atomic Rollbacks:{' '}
                                    <strong>{flashSurgeResult.atomicRollbacks}</strong> | Oversold:{' '}
                                    <strong>{flashSurgeResult.oversold}</strong>
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>

                {/* Scenario 2 */}
                <Grid item xs={12} sm={6} lg={3}>
                    <Paper variant="outlined" className={styles.simCard}>
                        <Box className={styles.simCardTop}>
                            <Box className={styles.simHeaderRow}>
                                <Chip label="Scenario 2" size="small" variant="tonal" color="info" />
                                <Tooltip
                                    arrow
                                    title="Submits 20 simultaneous identical requests sharing one protection key so capacity is deducted strictly once and 19 duplicates receive the saved confirmation"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                ERP &amp; Sensor Retry Storm
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                20 identical requests fired simultaneously with the same protection key.
                            </Typography>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title="Verifies duplicate-request deduplication and saved response replay with zero double-booked pallets"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="tonal"
                                        color="info"
                                        startIcon={<RepeatOutlinedIcon />}
                                        onClick={onRunRetryStorm}
                                        disabled={isResetting || runningScenario !== null || activeTrucks.length === 0}
                                        data-testid="btn-sim-2"
                                    >
                                        {runningScenario === 2 ? 'Firing 20 Duplicates...' : 'Run 20x Retry Storm'}
                                    </Button>
                                </span>
                            </Tooltip>

                            {retryStormResult && (
                                <Box
                                    className={`${styles.resultBox} ${styles.resultInfo}`}
                                    sx={{ mt: 1.25 }}
                                    data-testid="sim-2-result"
                                >
                                    <Chip
                                        label="Safe Replay"
                                        size="xSmall"
                                        color="info"
                                        variant="filled"
                                        sx={{ mr: 0.75, mb: 0.25 }}
                                    />
                                    Executed Once: <strong>{retryStormResult.executedOnce}</strong> | Safe
                                    Replays: <strong>{retryStormResult.idempotentReplays}</strong> | Double-Booked:{' '}
                                    <strong>{retryStormResult.doubleBooked}</strong>
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>

                {/* Scenario 3 */}
                <Grid item xs={12} sm={6} lg={3}>
                    <Paper variant="outlined" className={styles.simCard}>
                        <Box className={styles.simCardTop}>
                            <Box className={styles.simHeaderRow}>
                                <Chip label="Scenario 3" size="small" variant="tonal" color="error" />
                                <Tooltip
                                    arrow
                                    title="Simulates a mid-route refrigeration failure on the selected truck, filters compatible nearby trucks within the spoilage window, and ranks rescue plans locally"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                Mid-Route Cooling Failure
                            </Typography>
                            <TextField
                                select
                                size="small"
                                fullWidth
                                label="Target Active Truck"
                                value={selectedFailureTruckId}
                                onChange={(e) => onSelectFailureTruckId(e.target.value)}
                                disabled={activeTrucks.length === 0}
                                inputProps={{ 'data-testid': 'sim-3-truck-select' }}
                                sx={{ mt: 0.5 }}
                            >
                                {activeTrucks.length === 0 ? (
                                    <MenuItem value="">No active trucks</MenuItem>
                                ) : (
                                    activeTrucks.map((t) => (
                                        <MenuItem key={t.id} value={t.id}>
                                            {t.code} ({t.tempZone === 'FROZEN_MINUS_20' ? '-20°C' : '2–8°C'} ·{' '}
                                            {t.bookedPallets}p)
                                        </MenuItem>
                                    ))
                                )}
                            </TextField>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title="Reports a live cooling failure for the selected truck and populates ranked rescue plans in the emergency triage panel"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        color="error"
                                        startIcon={<WarningAmberOutlinedIcon />}
                                        onClick={onTriggerCoolingFailure}
                                        disabled={isResetting || runningScenario !== null || !selectedFailureTruckId}
                                        data-testid="btn-sim-3"
                                    >
                                        {runningScenario === 3 ? 'Triggering Alert...' : 'Trigger Cooling Failure'}
                                    </Button>
                                </span>
                            </Tooltip>

                            {coolingFailureResult && (
                                <Box
                                    className={`${styles.resultBox} ${styles.resultError}`}
                                    sx={{ mt: 1.25 }}
                                    data-testid="sim-3-result"
                                >
                                    {sanitizeMessageText(coolingFailureResult)}
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>

                {/* Scenario 4 */}
                <Grid item xs={12} sm={6} lg={3}>
                    <Paper variant="outlined" className={styles.simCard}>
                        <Box className={styles.simCardTop}>
                            <Box className={styles.simHeaderRow}>
                                <Chip label="Scenario 4" size="small" variant="tonal" color="warning" />
                                <Tooltip
                                    arrow
                                    title="Submits two competing rescue plan approvals against the same incident revision simultaneously so exactly one succeeds and the second is safely blocked"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                Dispatcher Override Race
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Competing approvals (Alpha vs Beta) submitted at the exact same instant.
                            </Typography>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title={
                                    canRunRace
                                        ? `Race two competing rescue approvals on Incident Rev ${openIncident!.version} using revision locking`
                                        : 'Trigger Scenario 3 first so an open cooling emergency with at least two proposed plans is active'
                                }
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="tonal"
                                        color="warning"
                                        startIcon={<CompareArrowsOutlinedIcon />}
                                        onClick={onRunOverrideRace}
                                        disabled={isResetting || runningScenario !== null || !canRunRace}
                                        data-testid="btn-sim-4"
                                    >
                                        {runningScenario === 4
                                            ? 'Racing Approvals...'
                                            : canRunRace
                                              ? `Run Approval Race (Rev ${openIncident!.version})`
                                              : 'Open Incident First (Sim 3)'}
                                    </Button>
                                </span>
                            </Tooltip>

                            {overrideRaceResult && (
                                <Box
                                    className={`${styles.resultBox} ${styles.resultWarning}`}
                                    sx={{ mt: 1.25 }}
                                    data-testid="sim-4-result"
                                >
                                    Approved: <strong>{formatActorLabel(overrideRaceResult.winnerDispatcher)}</strong> (
                                    {sanitizeMessageText(overrideRaceResult.versionTransition)}) | Blocked:{' '}
                                    <strong>{formatActorLabel(overrideRaceResult.loserDispatcher)}</strong> (Conflict
                                    Rejected)
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>
            </Grid>
        </Paper>
    );
};
