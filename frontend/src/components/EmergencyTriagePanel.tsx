import React, { useEffect, useState } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import {
    Alert,
    Box,
    Button,
    Chip,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import { CoolingIncident } from '../types/coldchain.types';
import {
    formatActorLabel,
    formatIncidentStatus,
    formatPlanStatus,
    sanitizeMessageText,
} from '../utils/uiFormatters';
import styles from './EmergencyTriagePanel.module.scss';

interface EmergencyTriagePanelProps {
    incidents: CoolingIncident[];
    approvingPlanId: string | null;
    onApprovePlan: (
        incident: CoolingIncident,
        rescuePlanId: string,
        dispatcherName: string,
    ) => void;
}

function formatCountdown(createdAt: string, windowMinutes: number, nowMs: number): string {
    const deadlineMs = new Date(createdAt).getTime() + windowMinutes * 60_000;
    const diffSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
    if (diffSec === 0) {
        return 'Expired (00m 00s)';
    }
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const EmergencyTriagePanel: React.FC<EmergencyTriagePanelProps> = ({
    incidents,
    approvingPlanId,
    onApprovePlan,
}) => {
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [dispatcherName, setDispatcherName] = useState('Dispatcher Alpha');

    useEffect(() => {
        const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <Paper
            variant="outlined"
            sx={{ p: 2.5 }}
            className={styles.panelPaper}
            data-testid="emergency-triage-panel"
        >
            <Box className={styles.panelHeader}>
                <Box>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                        Emergency Triage &amp; Local AI Rescue
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Deterministic safety guardrails + local weighted rescue scoring
                    </Typography>
                </Box>

                <Tooltip
                    arrow
                    title="Select which dispatcher identity is recorded in the permanent audit trail when approving a rescue plan"
                >
                    <TextField
                        select
                        size="small"
                        label="Dispatcher"
                        value={dispatcherName}
                        onChange={(e) => setDispatcherName(e.target.value)}
                        inputProps={{ 'data-testid': 'triage-dispatcher-select' }}
                        sx={{ minWidth: 165 }}
                    >
                        <MenuItem value="Dispatcher Alpha">Dispatcher Alpha</MenuItem>
                        <MenuItem value="Dispatcher Beta">Dispatcher Beta</MenuItem>
                        <MenuItem value="Operations Lead">Operations Lead</MenuItem>
                    </TextField>
                </Tooltip>
            </Box>

            {incidents.length === 0 ? (
                <Box className={styles.emptyBox}>
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                        No active cooling emergencies
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        Trigger Scenario 3 above to simulate a mid-route cooling failure and review ranked local AI rescue plans.
                    </Typography>
                </Box>
            ) : (
                <Stack spacing={2}>
                    {incidents.map((incident) => {
                        const isOpen = incident.status === 'OPEN';
                        const truckCode =
                            incident.truck?.code ??
                            `#${incident.truckId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;
                        const countdown = isOpen
                            ? formatCountdown(
                                  incident.createdAt,
                                  incident.remainingSpoilageMinutes,
                                  nowMs,
                              )
                            : 'Dispatched';

                        return (
                            <Paper
                                key={incident.id}
                                variant="outlined"
                                className={`${styles.incidentCard} ${isOpen ? styles.incidentOpen : ''}`}
                                data-testid={`incident-card-${incident.id}`}
                            >
                                <Box className={styles.incidentTop}>
                                    <Box>
                                        <Box className={styles.incidentTitleRow}>
                                            <Typography variant="subtitle2" fontWeight={700}>
                                                {truckCode}
                                            </Typography>
                                            <Chip
                                                size="xSmall"
                                                variant="tonal"
                                                color={isOpen ? 'error' : 'success'}
                                                label={formatIncidentStatus(incident.status)}
                                            />
                                            <Tooltip
                                                arrow
                                                title="Concurrency revision number — approval requires matching the active revision and increments it atomically to prevent double dispatch"
                                            >
                                                <Chip
                                                    size="xSmall"
                                                    variant="outlined"
                                                    color="primary"
                                                    label={`Rev ${incident.version}`}
                                                />
                                            </Tooltip>
                                        </Box>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{ display: 'block', mt: 0.5 }}
                                        >
                                            Reported Temp: <strong>{incident.reportedTempC.toFixed(1)}°C</strong> ·{' '}
                                            Distressed Cargo: <strong>{incident.distressedPallets} pallets</strong>
                                        </Typography>
                                    </Box>

                                    <Tooltip
                                        arrow
                                        title="Time remaining before cargo spoils; any candidate truck arriving at or after the spoilage deadline is automatically excluded"
                                    >
                                        <Box className={styles.spoilageBox}>
                                            <Typography variant="caption" color="text.secondary" display="block">
                                                {isOpen ? 'Spoilage Window' : 'Status'}
                                            </Typography>
                                            <Stack
                                                direction="row"
                                                spacing={0.5}
                                                alignItems="center"
                                                justifyContent="flex-end"
                                            >
                                                <ScheduleOutlinedIcon
                                                    sx={{ fontSize: 15 }}
                                                    color={isOpen ? 'error' : 'success'}
                                                />
                                                <Typography
                                                    variant="subtitle2"
                                                    fontWeight={700}
                                                    color={isOpen ? 'error.main' : 'success.main'}
                                                >
                                                    {countdown}
                                                </Typography>
                                            </Stack>
                                        </Box>
                                    </Tooltip>
                                </Box>

                                {!isOpen && incident.approvedBy && (
                                    <Alert severity="success" sx={{ mt: 1.5, py: 0.5 }}>
                                        Approved by <strong>{formatActorLabel(incident.approvedBy)}</strong> (Rev{' '}
                                        {incident.version})
                                    </Alert>
                                )}

                                {incident.rescuePlans.length === 0 ? (
                                    incident.distressedPallets === 0 ? (
                                        <Alert severity="info" sx={{ mt: 1.5 }}>
                                            No active cargo pallets aboard — truck marked out of service without requiring a rescue transfer.
                                        </Alert>
                                    ) : (
                                        <Alert severity="warning" sx={{ mt: 1.5 }}>
                                            No feasible safe rescue plan within spoilage window and compatible zone.
                                        </Alert>
                                    )
                                ) : (
                                    <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                                        {incident.rescuePlans.map((plan) => {
                                            const checks = plan.deterministicChecksJson;
                                            const isApproved = plan.status === 'APPROVED';
                                            const isSuperseded = plan.status === 'SUPERSEDED';

                                            return (
                                                <Paper
                                                    key={plan.id}
                                                    variant="outlined"
                                                    className={`${styles.planCard} ${
                                                        isApproved
                                                            ? styles.planApproved
                                                            : isSuperseded
                                                              ? styles.planSuperseded
                                                              : ''
                                                    }`}
                                                    data-testid={`rescue-plan-rank-${plan.rank}`}
                                                >
                                                    <Box className={styles.planHeader}>
                                                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                                            <Typography variant="subtitle2" fontWeight={700}>
                                                                Plan #{plan.rank}
                                                            </Typography>
                                                            <Tooltip
                                                                arrow
                                                                title="100% local AI score: Spoilage Safety Margin (45%) + Single-Truck Consolidation (25%) + Hub Alignment (20%) + Capacity Fit (10%)"
                                                            >
                                                                <Chip
                                                                    size="xSmall"
                                                                    variant="tonal"
                                                                    color="primary"
                                                                    label={`Score: ${plan.aiScore}/100`}
                                                                />
                                                            </Tooltip>
                                                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                                ETA {plan.etaMinutes}m
                                                            </Typography>
                                                        </Stack>

                                                        <Chip
                                                            size="xSmall"
                                                            variant="tonal"
                                                            color={
                                                                isApproved
                                                                    ? 'success'
                                                                    : isSuperseded
                                                                      ? 'default'
                                                                      : 'info'
                                                            }
                                                            label={formatPlanStatus(plan.status)}
                                                        />
                                                    </Box>

                                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                                        <Tooltip
                                                            arrow
                                                            title="Verified: Rescue truck compartment matches distressed cargo temperature zone"
                                                        >
                                                            <Chip
                                                                size="xSmall"
                                                                variant="tonal"
                                                                color={checks.tempMatch ? 'success' : 'error'}
                                                                icon={<CheckCircleOutlineIcon />}
                                                                label="Temperature Match"
                                                            />
                                                        </Tooltip>
                                                        <Tooltip
                                                            arrow
                                                            title="Verified: Rescue truck holds enough open pallet slots (re-verified under lock before commit)"
                                                        >
                                                            <Chip
                                                                size="xSmall"
                                                                variant="tonal"
                                                                color={checks.capacityVerified ? 'success' : 'error'}
                                                                icon={<VerifiedUserOutlinedIcon />}
                                                                label="Capacity Verified"
                                                            />
                                                        </Tooltip>
                                                        <Tooltip
                                                            arrow
                                                            title="Verified: Estimated intercept arrival time is strictly earlier than the cargo spoilage deadline"
                                                        >
                                                            <Chip
                                                                size="xSmall"
                                                                variant="tonal"
                                                                color={checks.withinSpoilageWindow ? 'success' : 'error'}
                                                                icon={<CheckCircleOutlineIcon />}
                                                                label="Arrives Before Spoilage"
                                                            />
                                                        </Tooltip>
                                                    </Stack>

                                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                                        {plan.allocationsJson.map((leg) => (
                                                            <Chip
                                                                key={`${plan.id}-${leg.truckId}`}
                                                                size="xSmall"
                                                                variant="outlined"
                                                                label={`→ ${leg.truckCode}: ${leg.pallets} pallets (ETA ${leg.etaMinutes}m)`}
                                                            />
                                                        ))}
                                                    </Stack>

                                                    <Box className={styles.rationaleBox}>
                                                        <Typography variant="caption" color="text.primary">
                                                            {sanitizeMessageText(plan.rationale)}
                                                        </Typography>
                                                    </Box>

                                                    {isOpen && plan.status === 'PROPOSED' && (
                                                        <Tooltip
                                                            arrow
                                                            title={`Dispatch Plan #${plan.rank} on Rev ${incident.version} with atomic capacity re-verification`}
                                                        >
                                                            <span>
                                                                <Button
                                                                    fullWidth
                                                                    size="small"
                                                                    variant="contained"
                                                                    color="primary"
                                                                    disabled={approvingPlanId !== null}
                                                                    data-testid={`btn-approve-plan-${plan.rank}`}
                                                                    onClick={() =>
                                                                        onApprovePlan(
                                                                            incident,
                                                                            plan.id,
                                                                            dispatcherName,
                                                                        )
                                                                    }
                                                                >
                                                                    {approvingPlanId === plan.id
                                                                        ? 'Approving...'
                                                                        : `Approve Plan #${plan.rank} (Rev ${incident.version})`}
                                                                </Button>
                                                            </span>
                                                        </Tooltip>
                                                    )}
                                                </Paper>
                                            );
                                        })}
                                    </Stack>
                                )}
                            </Paper>
                        );
                    })}
                </Stack>
            )}
        </Paper>
    );
};
