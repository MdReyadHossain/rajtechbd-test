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
import styles from './ChaosSimulatorBar.module.scss';

interface ChaosSimulatorBarProps {
    trucks: Truck[];
    openIncident: CoolingIncident | null;
    selectedFailureTruckId: string;
    onSelectFailureTruckId: (truckId: string) => void;
    runningScenario: number | null;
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
        <Paper variant="outlined" sx={{ p: 2.5 }} className={styles.bannerPaper}>
            <Box className={styles.sectionHeader}>
                <Box className={styles.titleRow}>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                        Scenario &amp; Concurrency Simulators
                    </Typography>
                    <Tooltip
                        arrow
                        title="Run each scenario with one click to verify PostgreSQL row locking, idempotency deduplication, local AI triage, and optimistic concurrency live"
                    >
                        <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                    </Tooltip>
                </Box>
                <Typography variant="caption" color="text.secondary">
                    Hover any button or badge for technical details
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
                                    title="Fires 50 parallel single and bidirectional 2-truck split bookings using sorted SELECT ... FOR UPDATE locks to guarantee zero overselling and zero deadlocks"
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
                                title="Sends 50 simultaneous POST /api/bookings calls mixing single-truck and reverse-ordered split legs"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        color="primary"
                                        startIcon={<BoltOutlinedIcon />}
                                        onClick={onRunFlashSurge}
                                        disabled={runningScenario !== null || activeTrucks.length < 2}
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
                                    title="Fires 20 simultaneous identical requests sharing one Idempotency-Key. PostgreSQL unique key enforces strictly once execution and caches the response for 19 replays"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                ERP &amp; IoT Retry Storm
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                20 identical requests fired simultaneously with the same Idempotency-Key.
                            </Typography>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title="Tests in-flight duplicate coalescing and X-Idempotent-Replay: true cached replay without double-booking capacity"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="tonal"
                                        color="info"
                                        startIcon={<RepeatOutlinedIcon />}
                                        onClick={onRunRetryStorm}
                                        disabled={runningScenario !== null || activeTrucks.length === 0}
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
                                        label="IDEMPOTENT REPLAY"
                                        size="xSmall"
                                        color="info"
                                        variant="filled"
                                        sx={{ mr: 0.75, mb: 0.25 }}
                                    />
                                    Executed Once: <strong>{retryStormResult.executedOnce}</strong> | Idempotent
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
                                    title="Sends POST /api/iot/alerts to flag a truck as COOLING_FAILURE, filters compatible rescue trucks deterministically, and ranks rescue plans with the 100% local AI scorer"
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
                                title="Triggers an IoT COOLING_FAILURE webhook for the selected truck and populates ranked rescue plans in the triage panel"
                            >
                                <span>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        color="error"
                                        startIcon={<WarningAmberOutlinedIcon />}
                                        onClick={onTriggerCoolingFailure}
                                        disabled={runningScenario !== null || !selectedFailureTruckId}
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
                                    {coolingFailureResult}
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
                                    title="Fires two competing POST /api/incidents/:id/approve calls with the same expectedVersion simultaneously. Optimistic concurrency guarantees exactly one 200 OK winner and one 409 Conflict loser"
                                >
                                    <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
                                </Tooltip>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                                Dispatcher Override Race
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Competing approvals (Alpha vs Beta) fired at the exact same millisecond.
                            </Typography>
                        </Box>

                        <Box>
                            <Tooltip
                                arrow
                                title={
                                    canRunRace
                                        ? `Race two competing plans on incident v${openIncident!.version} using optimistic version locking`
                                        : 'Trigger Scenario 3 first so an OPEN cooling incident with 2+ rescue plans is active'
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
                                        disabled={runningScenario !== null || !canRunRace}
                                        data-testid="btn-sim-4"
                                    >
                                        {runningScenario === 4
                                            ? 'Racing Approvals...'
                                            : canRunRace
                                              ? `Race Approval (v${openIncident!.version})`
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
                                    Winner: <strong>{overrideRaceResult.winnerStatus} OK</strong> (
                                    {overrideRaceResult.versionTransition}) | Loser:{' '}
                                    <strong>{overrideRaceResult.loserStatus} Conflict</strong> (Rejected)
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>
            </Grid>
        </Paper>
    );
};
