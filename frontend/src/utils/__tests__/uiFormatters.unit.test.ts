import { describe, expect, it } from 'vitest';
import { mockAuditLogs } from '../../test/fixtures';
import {
    findDevTextViolations,
    formatActorLabel,
    formatAuditDetailsSummary,
    formatAuditDetailsTooltip,
    formatAuditEventType,
    formatEntityLabel,
    formatIncidentStatus,
    formatPlanStatus,
    formatReasonBadge,
    formatTempZone,
    formatTruckStatus,
    humanizeIdentifier,
    sanitizeMessageText,
} from '../uiFormatters';

describe('uiFormatters — Human-Readable Copy & Zero Developer Jargon', () => {
    it('humanizes camelCase, PascalCase, snake_case, and kebab-case identifiers cleanly', () => {
        expect(humanizeIdentifier('expectedVersion')).toBe('Expected Version');
        expect(humanizeIdentifier('CoolingIncident')).toBe('Cooling Incident');
        expect(humanizeIdentifier('OVERRIDE_CONFLICT_REJECTED')).toBe(
            'Override Conflict Rejected',
        );
        expect(humanizeIdentifier('spoilage-window-minutes')).toBe(
            'Spoilage Window Minutes',
        );
    });

    it('formats temperature zones, truck statuses, incident statuses, and plan statuses without enum tokens', () => {
        expect(formatTempZone('FROZEN_MINUS_20')).toBe('-20°C Frozen');
        expect(formatTempZone('CHILLED_2_TO_8')).toBe('2–8°C Chilled');

        expect(formatTruckStatus('ACTIVE')).toBe('Active');
        expect(formatTruckStatus('COOLING_FAILURE')).toBe('Cooling Failure');
        expect(formatTruckStatus('RESCUE_IN_PROGRESS')).toBe('Rescue in Progress');
        expect(formatTruckStatus('OFFLINE')).toBe('Out of Service');

        expect(formatIncidentStatus('OPEN')).toBe('Open');
        expect(formatIncidentStatus('RESCUE_DISPATCHED')).toBe('Rescue Dispatched');
        expect(formatIncidentStatus('RESOLVED')).toBe('Resolved');

        expect(formatPlanStatus('PROPOSED')).toBe('Proposed');
        expect(formatPlanStatus('APPROVED')).toBe('Approved');
        expect(formatPlanStatus('SUPERSEDED')).toBe('Superseded');
    });

    it('formats actors, entities, audit event types, and reason codes cleanly', () => {
        expect(formatActorLabel('OPS-DISPATCHER-UI')).toBe('Operations Dispatcher');
        expect(formatActorLabel('ERP-RETRY-GATEWAY')).toBe('Partner Order Gateway');
        expect(formatActorLabel('ERP-SURGE-07')).toBe('Warehouse Order #07');
        expect(formatActorLabel('IOT-SENSOR-TRK-FRZ-01')).toBe(
            'Telemetry Sensor (TRK-FRZ-01)',
        );
        expect(formatActorLabel('Dispatcher_Alpha')).toBe('Dispatcher Alpha');

        expect(formatEntityLabel('CoolingIncident', '550e8400-e29b-41d4')).toBe(
            'Incident · #550E8400',
        );
        expect(formatEntityLabel('IdempotencyKey', 'sim2-retry-storm-999')).toBe(
            'Protection Key · #SIM2RETR',
        );
        expect(formatEntityLabel('SYSTEM', 'seed')).toBe('System · Fleet Dataset');

        expect(formatAuditEventType('ALL')).toBe('All Events');
        expect(formatAuditEventType('SPLIT_ROLLBACK')).toBe('Split Booking Rolled Back');
        expect(formatAuditEventType('IDEMPOTENT_REPLAY')).toBe(
            'Duplicate Request Replayed',
        );
        expect(formatAuditEventType('OVERRIDE_CONFLICT_REJECTED')).toBe(
            'Competing Approval Rejected',
        );

        expect(formatReasonBadge('OPTIMISTIC_LOCK_CONFLICT')).toBe('Concurrent Update');
        expect(formatReasonBadge('TEMP_ZONE_MISMATCH')).toBe('Temperature Mismatch');
    });

    it('sanitizes backend messages and converts all audit log summaries & tooltips with zero dev text violations', () => {
        const rawBackendMsg =
            'Selected TRK-FRZ-02 for 6 FROZEN_MINUS_20 pallets on COOLING_FAILURE (v1 -> v2, approvedBy: Dispatcher Alpha)';
        const sanitized = sanitizeMessageText(rawBackendMsg);
        expect(sanitized).toContain('-20°C Frozen');
        expect(sanitized).toContain('Cooling Failure');
        expect(sanitized).toContain('(Rev 1 → 2');
        expect(findDevTextViolations(sanitized)).toEqual([]);

        for (const log of mockAuditLogs) {
            const eventLabel = formatAuditEventType(log.eventType);
            const actorLabel = formatActorLabel(log.actor);
            const entityLabel = formatEntityLabel(log.entityType, log.entityId);
            const summary = formatAuditDetailsSummary(log.eventType, log.details);
            const tooltip = formatAuditDetailsTooltip(log.details);

            const combined = `${eventLabel} | ${actorLabel} | ${entityLabel} | ${summary} | ${tooltip}`;
            expect(findDevTextViolations(combined)).toEqual([]);
        }

        const replayTooltip = formatAuditDetailsTooltip({
            endpoint: 'POST /api/bookings',
            replayedStatusCode: 201,
        });
        expect(replayTooltip).toBe(
            'Operation: Pallet Booking Reservation · Original Outcome: Confirmed',
        );
        expect(findDevTextViolations(replayTooltip)).toEqual([]);
    });

    it('findDevTextViolations catches camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE, raw JSON, SQL, and HTTP jargon', () => {
        expect(findDevTextViolations('expectedVersion')).toContain(
            'CamelCase token: "expectedVersion"',
        );
        expect(findDevTextViolations('ColdChain CoolingIncident')).toEqual(
            expect.arrayContaining([
                'PascalCase token: "ColdChain"',
                'PascalCase token: "CoolingIncident"',
            ]),
        );
        expect(findDevTextViolations('SPLIT_ROLLBACK booked_pallets')).toEqual(
            expect.arrayContaining([
                'Snake-case token: "SPLIT_ROLLBACK"',
                'Snake-case token: "booked_pallets"',
            ]),
        );
        expect(findDevTextViolations('{"truckId":"123"}')).toContain(
            'Raw JSON object exposed',
        );
        expect(
            findDevTextViolations(
                'SELECT ... FOR UPDATE via POST /api/bookings HTTP 201 409 Conflict Idempotency-Key',
            ).length,
        ).toBeGreaterThanOrEqual(4);
    });
});
