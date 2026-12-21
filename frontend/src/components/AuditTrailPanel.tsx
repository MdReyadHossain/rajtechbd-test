import React from 'react';
import { AuditLog } from '../types/coldchain.types';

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

function getEventBadgeClass(eventType: string): string {
    switch (eventType) {
        case 'BOOKING_CONFIRMED':
        case 'RESCUE_APPROVED':
            return 'audit-badge-green';
        case 'SPLIT_ROLLBACK':
        case 'BOOKING_REJECTED':
        case 'OVERRIDE_CONFLICT_REJECTED':
        case 'RESCUE_COMMIT_REJECTED':
            return 'audit-badge-red';
        case 'IDEMPOTENT_REPLAY':
        case 'IOT_ALERT_DEDUPLICATED':
            return 'audit-badge-indigo';
        case 'INCIDENT_OPENED':
            return 'audit-badge-amber';
        default:
            return 'audit-badge-slate';
    }
}

function formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

function summarizeDetails(details: Record<string, unknown>): string {
    const raw = JSON.stringify(details);
    return raw.length > 180 ? `${raw.slice(0, 177)}...` : raw;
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
        <section className="panel audit-panel" data-testid="audit-trail-panel">
            <div className="panel-header audit-header">
                <div>
                    <h2 className="panel-title">Immutable Audit Trail &amp; Live Event Log</h2>
                    <p className="panel-desc">
                        Append-only PostgreSQL log (independent transaction persists rolled-back conflicts &amp; split rollbacks)
                    </p>
                </div>
                <span className="audit-count">
                    Showing {filteredLogs.length} / {logs.length} events
                </span>
            </div>

            <div className="filter-pills" role="tablist" aria-label="Filter audit events">
                {FILTER_OPTIONS.map((filter) => {
                    const count =
                        filter === 'ALL'
                            ? logs.length
                            : logs.filter((l) => l.eventType === filter).length;
                    return (
                        <button
                            key={filter}
                            type="button"
                            className={`filter-pill ${activeFilter === filter ? 'filter-pill-active' : ''}`}
                            onClick={() => onSelectFilter(filter)}
                            data-testid={`audit-filter-${filter}`}
                        >
                            {filter.replace(/_/g, ' ')} ({count})
                        </button>
                    );
                })}
            </div>

            <div className="audit-table-wrap">
                <table className="audit-table">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>Event Type</th>
                            <th>Actor</th>
                            <th>Entity</th>
                            <th>Ver</th>
                            <th>Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredLogs.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="audit-empty">
                                    No audit entries match this filter yet.
                                </td>
                            </tr>
                        ) : (
                            filteredLogs.map((log) => {
                                const isConflict =
                                    log.eventType === 'OVERRIDE_CONFLICT_REJECTED' ||
                                    log.eventType === 'SPLIT_ROLLBACK';
                                return (
                                    <tr
                                        key={log.id}
                                        className={isConflict ? 'audit-row-highlight' : ''}
                                    >
                                        <td className="mono">{formatTime(log.createdAt)}</td>
                                        <td>
                                            <span
                                                className={`audit-badge ${getEventBadgeClass(log.eventType)}`}
                                            >
                                                {log.eventType}
                                            </span>
                                        </td>
                                        <td className="mono">{log.actor}</td>
                                        <td className="mono">
                                            {log.entityType}:{log.entityId.slice(0, 14)}
                                        </td>
                                        <td className="mono">
                                            {log.version !== null ? `v${log.version}` : '—'}
                                        </td>
                                        <td className="mono audit-details-cell" title={JSON.stringify(log.details, null, 2)}>
                                            {summarizeDetails(log.details)}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
};
