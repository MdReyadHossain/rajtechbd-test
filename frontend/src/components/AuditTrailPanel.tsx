import React from 'react';
import {
    Box,
    Chip,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography,
} from 'convertupleads-theme';
import { AuditLog } from '../types/coldchain.types';
import styles from './AuditTrailPanel.module.scss';

interface AuditTrailPanelProps {
    logs: AuditLog[];
    activeFilter: string;
    onSelectFilter: (filter: string) => void;
}

const FILTER_OPTIONS = [
    'ALL',
    'BOOKING_CONFIRMED',
    'SPLIT_ROLLBACK',
    'BOOKING_REJECTED',
    'IDEMPOTENT_REPLAY',
    'INCIDENT_OPENED',
    'RESCUE_APPROVED',
    'OVERRIDE_CONFLICT_REJECTED',
] as const;

function getEventColor(
    eventType: string,
): 'success' | 'error' | 'info' | 'warning' | 'default' {
    switch (eventType) {
        case 'BOOKING_CONFIRMED':
        case 'RESCUE_APPROVED':
            return 'success';
        case 'SPLIT_ROLLBACK':
        case 'BOOKING_REJECTED':
        case 'OVERRIDE_CONFLICT_REJECTED':
        case 'RESCUE_COMMIT_REJECTED':
            return 'error';
        case 'IDEMPOTENT_REPLAY':
        case 'IOT_ALERT_DEDUPLICATED':
            return 'info';
        case 'INCIDENT_OPENED':
            return 'warning';
        default:
            return 'default';
    }
}

function formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

function summarizeDetails(details: Record<string, unknown>): string {
    const raw = JSON.stringify(details);
    return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw;
}

export const AuditTrailPanel: React.FC<AuditTrailPanelProps> = ({
    logs,
    activeFilter,
    onSelectFilter,
}) => {
    const filteredLogs =
        activeFilter === 'ALL'
            ? logs
            : logs.filter((log) => log.eventType === activeFilter);

    return (
        <Paper
            variant="outlined"
            sx={{ p: 2.5 }}
            className={styles.panelPaper}
            data-testid="audit-trail-panel"
        >
            <Box className={styles.panelHeader}>
                <Box>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                        Immutable Audit Trail
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Append-only PostgreSQL event log (persists rolled-back conflicts &amp; retries independently)
                    </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Showing {filteredLogs.length} / {logs.length} events
                </Typography>
            </Box>

            <Box className={styles.filterRow} role="tablist" aria-label="Filter audit events">
                {FILTER_OPTIONS.map((filter) => {
                    const count =
                        filter === 'ALL'
                            ? logs.length
                            : logs.filter((l) => l.eventType === filter).length;
                    const active = activeFilter === filter;

                    return (
                        <Tooltip
                            key={filter}
                            arrow
                            title={`Filter audit trail by ${filter.replace(/_/g, ' ')}`}
                        >
                            <Chip
                                clickable
                                size="small"
                                color={active ? 'primary' : 'default'}
                                variant={active ? 'filled' : 'outlined'}
                                label={`${filter.replace(/_/g, ' ')} (${count})`}
                                onClick={() => onSelectFilter(filter)}
                                data-testid={`audit-filter-${filter}`}
                            />
                        </Tooltip>
                    );
                })}
            </Box>

            <TableContainer component={Paper} variant="outlined" className={styles.tableContainer}>
                <Table variant="bordered" size="small" stickyHeader>
                    <TableHead>
                        <TableRow>
                            <TableCell>Time</TableCell>
                            <TableCell>Event Type</TableCell>
                            <TableCell>Actor</TableCell>
                            <TableCell>Entity</TableCell>
                            <TableCell>Ver</TableCell>
                            <TableCell>Details</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredLogs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                                    <Typography variant="body2" color="text.secondary">
                                        No audit entries match this filter yet.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredLogs.map((log) => {
                                const isConflict =
                                    log.eventType === 'OVERRIDE_CONFLICT_REJECTED' ||
                                    log.eventType === 'SPLIT_ROLLBACK';
                                return (
                                    <TableRow
                                        key={log.id}
                                        className={isConflict ? styles.conflictRow : ''}
                                    >
                                        <TableCell className={styles.monoText}>
                                            {formatTime(log.createdAt)}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="xSmall"
                                                variant="tonal"
                                                color={getEventColor(log.eventType)}
                                                label={log.eventType}
                                            />
                                        </TableCell>
                                        <TableCell className={styles.monoText}>{log.actor}</TableCell>
                                        <TableCell className={styles.monoText}>
                                            {log.entityType}:{log.entityId.slice(0, 14)}
                                        </TableCell>
                                        <TableCell className={styles.monoText}>
                                            {log.version !== null ? `v${log.version}` : '—'}
                                        </TableCell>
                                        <TableCell className={`${styles.monoText} ${styles.detailsCell}`}>
                                            <Tooltip arrow title={JSON.stringify(log.details, null, 2)}>
                                                <span>{summarizeDetails(log.details)}</span>
                                            </Tooltip>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Paper>
    );
};
