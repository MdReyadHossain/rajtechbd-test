import {
    IncidentStatus,
    RescuePlanStatus,
    TempZone,
    TruckStatus,
} from '../types/coldchain.types';

const AUDIT_EVENT_LABELS: Record<string, string> = {
    ALL: 'All Events',
    SYSTEM_SEEDED: 'System Seeded',
    SYSTEM_RESET: 'System Reset',
    BOOKING_CONFIRMED: 'Booking Confirmed',
    SPLIT_ROLLBACK: 'Split Booking Rolled Back',
    BOOKING_REJECTED: 'Booking Rejected',
    IDEMPOTENT_REPLAY: 'Duplicate Request Replayed',
    INCIDENT_OPENED: 'Cooling Incident Opened',
    IOT_ALERT_DEDUPLICATED: 'Duplicate Sensor Alert Merged',
    RESCUE_APPROVED: 'Rescue Plan Approved',
    OVERRIDE_CONFLICT_REJECTED: 'Competing Approval Rejected',
    RESCUE_COMMIT_REJECTED: 'Rescue Commit Rejected',
};

const ENTITY_TYPE_LABELS: Record<string, string> = {
    SYSTEM: 'System',
    DATABASE: 'System',
    SHIPMENT: 'Shipment',
    TRUCK: 'Truck',
    INCIDENT: 'Incident',
    COOLINGINCIDENT: 'Incident',
    COOLING_INCIDENT: 'Incident',
    RESCUEPLAN: 'Rescue Plan',
    RESCUE_PLAN: 'Rescue Plan',
    IDEMPOTENCYKEY: 'Protection Key',
    IDEMPOTENCY_KEY: 'Protection Key',
};

const REASON_CODE_LABELS: Record<string, string> = {
    INSUFFICIENT_CAPACITY: 'Insufficient Capacity',
    TEMP_ZONE_MISMATCH: 'Temperature Mismatch',
    TRUCK_NOT_ACTIVE: 'Truck Unavailable',
    TRUCK_NOT_FOUND: 'Truck Not Found',
    DUPLICATE_REFERENCE_CODE: 'Duplicate Reference',
    OPTIMISTIC_LOCK_CONFLICT: 'Concurrent Update',
    RESCUE_INSUFFICIENT_CAPACITY: 'Capacity Unavailable',
    RESCUE_TEMP_MISMATCH: 'Temperature Mismatch',
    RESCUE_TRUCK_NOT_ACTIVE: 'Rescue Truck Unavailable',
    RESCUE_SPOILAGE_WINDOW_EXPIRED: 'Spoilage Window Expired',
    IDEMPOTENCY_KEY_ENDPOINT_MISMATCH: 'Key Reused Across Operations',
    IN_FLIGHT_CONFLICT: 'Request Already Processing',
};

const DETAIL_KEY_LABELS: Record<string, string> = {
    referenceCode: 'Reference',
    cargoType: 'Cargo',
    tempZone: 'Temperature Zone',
    requiredTempZone: 'Required Zone',
    truckTempZone: 'Truck Zone',
    expectedTempZone: 'Expected Zone',
    actualTempZone: 'Actual Zone',
    totalPallets: 'Total Pallets',
    requestedPallets: 'Requested Pallets',
    requiredPallets: 'Required Pallets',
    availablePallets: 'Available Pallets',
    distressedPallets: 'At-Risk Pallets',
    remainingSpoilageMinutes: 'Spoilage Window',
    spoilageWindowMinutes: 'Spoilage Window',
    reportedTempC: 'Reported Temperature',
    splitShipment: 'Split Shipment',
    rolledBack: 'Atomic Rollback',
    truckCode: 'Truck',
    distressedTruckCode: 'Distressed Truck',
    planRank: 'Approved Plan',
    aiScore: 'Rescue Score',
    etaMinutes: 'Estimated Arrival',
    previousVersion: 'Previous Revision',
    newVersion: 'Updated Revision',
    expectedVersion: 'Submitted Revision',
    currentVersion: 'Current Revision',
    currentStatus: 'Current Status',
    winningDispatcher: 'Approved By',
    generatedPlansCount: 'Rescue Plans Ranked',
    eligibleCandidateCount: 'Compatible Trucks',
    hubs: 'Regional Hubs',
    trucks: 'Refrigerated Trucks',
    shipments: 'Active Shipments',
    allocations: 'Pallet Allocations',
    reason: 'Summary',
    reasonCode: 'Outcome',
    endpoint: 'Operation',
    replayedStatusCode: 'Original Outcome',
    statusCode: 'Original Outcome',
};

const SKIPPED_DETAIL_KEYS = new Set([
    'truckId',
    'distressedTruckId',
    'rescueTruckId',
    'approvedPlanId',
    'attemptedPlanId',
    'winningPlanId',
    'idempotencyKey',
    'key',
    'requestedLegs',
    'rejectedCandidates',
    'legs',
    'rescueAllocations',
]);

/**
 * Converts any camelCase, PascalCase, SNAKE_CASE, or kebab-case token into clean Title Case words.
 */
export function humanizeIdentifier(raw: string): string {
    if (!raw) return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';

    const spaced = trimmed
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return spaced
        .split(' ')
        .map((word) => {
            if (/^(TRK|HUB|SHP|ETA|AI)$/i.test(word)) {
                return word.toUpperCase();
            }
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .join(' ');
}

export function formatTempZone(zone: TempZone | string): string {
    if (zone === 'FROZEN_MINUS_20') return '-20°C Frozen';
    if (zone === 'CHILLED_2_TO_8') return '2–8°C Chilled';
    return humanizeIdentifier(String(zone));
}

export function formatTruckStatus(status: TruckStatus | string): string {
    switch (status) {
        case 'ACTIVE':
            return 'Active';
        case 'COOLING_FAILURE':
            return 'Cooling Failure';
        case 'RESCUE_IN_PROGRESS':
            return 'Rescue in Progress';
        case 'OFFLINE':
            return 'Out of Service';
        default:
            return humanizeIdentifier(String(status));
    }
}

export function formatIncidentStatus(status: IncidentStatus | string): string {
    switch (status) {
        case 'OPEN':
            return 'Open';
        case 'RESCUE_DISPATCHED':
            return 'Rescue Dispatched';
        case 'RESOLVED':
            return 'Resolved';
        default:
            return humanizeIdentifier(String(status));
    }
}

export function formatPlanStatus(status: RescuePlanStatus | string): string {
    switch (status) {
        case 'PROPOSED':
            return 'Proposed';
        case 'APPROVED':
            return 'Approved';
        case 'SUPERSEDED':
            return 'Superseded';
        default:
            return humanizeIdentifier(String(status));
    }
}

export function formatAuditEventType(eventType: string): string {
    if (AUDIT_EVENT_LABELS[eventType]) {
        return AUDIT_EVENT_LABELS[eventType];
    }
    return humanizeIdentifier(eventType);
}

export function formatReasonBadge(reasonCode?: string | null): string {
    if (!reasonCode) return 'Notice';
    if (REASON_CODE_LABELS[reasonCode]) {
        return REASON_CODE_LABELS[reasonCode];
    }
    return humanizeIdentifier(reasonCode);
}

export function formatActorLabel(actor: string): string {
    if (!actor) return 'System';
    const trimmed = actor.trim();

    if (trimmed.toUpperCase() === 'SYSTEM') return 'System';
    if (trimmed.toUpperCase() === 'OPS-DISPATCHER-UI') return 'Operations Dispatcher';
    if (
        trimmed.toUpperCase() === 'ERP-RETRY-GATEWAY' ||
        trimmed.toUpperCase() === 'ERP-RETRY-STORM'
    ) {
        return 'Partner Order Gateway';
    }

    const surgeMatch = trimmed.match(/^ERP[-_ ]SURGE[-_ ](\d+)$/i);
    if (surgeMatch) {
        return `Warehouse Order #${surgeMatch[1]}`;
    }

    const sensorMatch = trimmed.match(/^IOT[-_ ]SENSOR[-_ ](TRK-[A-Z]+-\d+|\d+)$/i);
    if (sensorMatch) {
        return `Telemetry Sensor (${sensorMatch[1].toUpperCase()})`;
    }

    if (/^(TRK|HUB|SHP)-[A-Z0-9-]+$/i.test(trimmed)) {
        return trimmed.toUpperCase();
    }

    // Preserve already human-friendly names like "Dispatcher Alpha" or "Operations Dispatcher"
    if (/^[A-Z][a-z]+(\s+[A-Z0-9][a-z0-9]*)*$/.test(trimmed)) {
        return trimmed;
    }

    return humanizeIdentifier(trimmed);
}

export function formatEntityLabel(entityType: string, entityId: string): string {
    const normalizedKey = (entityType || '')
        .replace(/[^a-zA-Z0-9_]/g, '')
        .toUpperCase();
    const typeLabel =
        ENTITY_TYPE_LABELS[normalizedKey] || humanizeIdentifier(entityType || 'Record');

    if (
        !entityId ||
        entityId.toLowerCase() === 'seed' ||
        entityId.toLowerCase() === 'reset' ||
        entityId.toUpperCase() === 'COLDCHAIN_SEED'
    ) {
        return `${typeLabel} · Fleet Dataset`;
    }

    if (/^(SHP|TRK|HUB)-[A-Z0-9-]+$/i.test(entityId)) {
        const shortRef = entityId.toUpperCase().slice(0, 14);
        return `${typeLabel} · ${shortRef}`;
    }

    // Short uppercase reference badge without UUID dashes or camelCase keys
    const cleanShort = entityId
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 8)
        .toUpperCase();
    return cleanShort ? `${typeLabel} · #${cleanShort}` : typeLabel;
}

export function sanitizeMessageText(raw: string): string {
    if (!raw) return '';
    return raw
        .replace(/\bFROZEN_MINUS_20\b/g, '-20°C Frozen')
        .replace(/\bCHILLED_2_TO_8\b/g, '2–8°C Chilled')
        .replace(/\bCOOLING_FAILURE\b/g, 'Cooling Failure')
        .replace(/\bRESCUE_IN_PROGRESS\b/g, 'Rescue in Progress')
        .replace(/\bRESCUE_DISPATCHED\b/g, 'Rescue Dispatched')
        .replace(/\bBOOKING_CONFIRMED\b/g, 'Booking Confirmed')
        .replace(/\bSPLIT_ROLLBACK\b/g, 'Split Booking Rolled Back')
        .replace(/\bOVERRIDE_CONFLICT_REJECTED\b/g, 'Competing Approval Rejected')
        .replace(/\bIDEMPOTENT_REPLAY\b/g, 'Duplicate Request Replayed')
        .replace(/\bOPTIMISTIC_LOCK_CONFLICT\b/g, 'Concurrent Update')
        .replace(/\bACTIVE\b/g, 'Active')
        .replace(/\bOPEN\b/g, 'Open')
        .replace(/\bRESOLVED\b/g, 'Resolved')
        .replace(/\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b/g, (token) =>
            humanizeIdentifier(token),
        )
        .replace(/\bapprovedBy:/g, 'approved by')
        .replace(/\(v(\d+)\s*->\s*v(\d+)\)/g, '(Rev $1 → $2)')
        .replace(/\bv(\d+)\s*->\s*v(\d+)\b/g, 'Rev $1 → $2');
}

function formatScalarDetailValue(key: string, value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') {
        if (key === 'replayedStatusCode' || key === 'statusCode') {
            return value >= 200 && value < 300 ? 'Confirmed' : 'Rejected';
        }
        if (key.toLowerCase().includes('tempc')) return `${value.toFixed(1)}°C`;
        if (key.toLowerCase().includes('minutes')) return `${value} min`;
        if (key === 'aiScore') return `${value}/100`;
        if (key.toLowerCase().includes('version')) return `Rev ${value}`;
        if (key === 'planRank') return `Plan #${value}`;
        return String(value);
    }
    const str = String(value);
    if (key === 'endpoint') {
        if (str.includes('/bookings')) return 'Pallet Booking Reservation';
        if (str.includes('/iot/alerts')) return 'Cooling Sensor Alert';
        if (str.includes('/incidents')) return 'Rescue Plan Approval';
        return 'Operational Request';
    }
    if (str === 'FROZEN_MINUS_20' || str === 'CHILLED_2_TO_8') {
        return formatTempZone(str);
    }
    if (REASON_CODE_LABELS[str]) {
        return REASON_CODE_LABELS[str];
    }
    if (AUDIT_EVENT_LABELS[str]) {
        return AUDIT_EVENT_LABELS[str];
    }
    if (['ACTIVE', 'COOLING_FAILURE', 'RESCUE_IN_PROGRESS', 'OFFLINE'].includes(str)) {
        return formatTruckStatus(str);
    }
    if (['OPEN', 'RESOLVED'].includes(str)) {
        return formatIncidentStatus(str);
    }
    if (
        key === 'winningDispatcher' ||
        key === 'approvedBy' ||
        key === 'actor' ||
        key === 'dispatcherName'
    ) {
        return formatActorLabel(str);
    }
    if (/^[A-Za-z0-9]+_[A-Za-z0-9_]+$/.test(str)) {
        return humanizeIdentifier(str);
    }
    return sanitizeMessageText(str);
}

export function formatAuditDetailsSummary(
    eventType: string,
    details: Record<string, unknown>,
): string {
    if (!details || Object.keys(details).length === 0) {
        return 'Recorded in operational log';
    }

    switch (eventType) {
        case 'SYSTEM_SEEDED':
        case 'SYSTEM_RESET': {
            const hubs = details.hubs ?? 4;
            const trucks = details.trucks ?? 8;
            const shipments = details.shipments ?? 3;
            return `Initialized ${hubs} regional hubs, ${trucks} refrigerated trucks, and ${shipments} active shipments`;
        }
        case 'BOOKING_CONFIRMED': {
            const cargo = details.cargoType ? String(details.cargoType) : 'Cargo shipment';
            const pallets = details.totalPallets ?? '';
            const zone = details.tempZone ? formatTempZone(String(details.tempZone)) : '';
            const legs = Array.isArray(details.legs)
                ? (details.legs as Array<{ truckCode?: string; pallets?: number }>)
                      .map((l) =>
                          l.truckCode ? `${l.truckCode} (${l.pallets ?? 0}p)` : '',
                      )
                      .filter(Boolean)
                      .join(' + ')
                : '';
            const parts = [
                cargo,
                pallets ? `${pallets} pallets` : '',
                zone,
                legs ? `via ${legs}` : '',
            ].filter(Boolean);
            return parts.join(' · ');
        }
        case 'SPLIT_ROLLBACK':
        case 'BOOKING_REJECTED': {
            const reason = details.reason
                ? sanitizeMessageText(String(details.reason))
                : formatReasonBadge(String(details.reasonCode ?? ''));
            return eventType === 'SPLIT_ROLLBACK'
                ? `All legs rolled back safely · ${reason}`
                : reason;
        }
        case 'IDEMPOTENT_REPLAY': {
            return 'Duplicate request detected · Original confirmation replayed without extra pallet deduction';
        }
        case 'INCIDENT_OPENED': {
            const truck = details.truckCode ? String(details.truckCode) : 'Truck';
            const temp =
                typeof details.reportedTempC === 'number'
                    ? `${details.reportedTempC.toFixed(1)}°C`
                    : '';
            const pallets = details.distressedPallets ?? 0;
            const plans = details.generatedPlansCount ?? 0;
            return `${truck} temperature excursion${temp ? ` (${temp})` : ''} · ${pallets} pallets at risk · ${plans} rescue plans ranked`;
        }
        case 'IOT_ALERT_DEDUPLICATED': {
            const truck = details.truckCode ? String(details.truckCode) : 'Truck';
            const temp =
                typeof details.reportedTempC === 'number'
                    ? `${details.reportedTempC.toFixed(1)}°C`
                    : '';
            return `Merged repeated sensor alert for ${truck}${temp ? ` (updated to ${temp})` : ''}`;
        }
        case 'RESCUE_APPROVED': {
            const truck = details.distressedTruckCode
                ? String(details.distressedTruckCode)
                : 'distressed truck';
            const rank = details.planRank ? `Plan #${details.planRank}` : 'Rescue plan';
            const allocs = Array.isArray(details.rescueAllocations)
                ? (
                      details.rescueAllocations as Array<{
                          truckCode?: string;
                          pallets?: number;
                      }>
                  )
                      .map((a) =>
                          a.truckCode ? `${a.truckCode} (${a.pallets ?? 0}p)` : '',
                      )
                      .filter(Boolean)
                      .join(' + ')
                : '';
            const rev =
                details.previousVersion && details.newVersion
                    ? `Rev ${details.previousVersion} → ${details.newVersion}`
                    : '';
            return [
                `${rank} dispatched for ${truck}`,
                allocs ? `to ${allocs}` : '',
                rev,
            ]
                .filter(Boolean)
                .join(' · ');
        }
        case 'OVERRIDE_CONFLICT_REJECTED': {
            const winner = details.winningDispatcher
                ? formatActorLabel(String(details.winningDispatcher))
                : 'another dispatcher';
            const curVer = details.currentVersion ? `Rev ${details.currentVersion}` : '';
            return `Blocked duplicate approval · Already resolved by ${winner}${curVer ? ` (${curVer})` : ''}`;
        }
        case 'RESCUE_COMMIT_REJECTED': {
            const reason = details.reason
                ? sanitizeMessageText(String(details.reason))
                : 'Rescue capacity changed before dispatch';
            return `Dispatch halted safely · ${reason}`;
        }
        default: {
            if (details.reason) {
                return sanitizeMessageText(String(details.reason));
            }
            return formatAuditDetailsTooltip(details).split(' · ').slice(0, 3).join(' · ');
        }
    }
}

export function formatAuditDetailsTooltip(details: Record<string, unknown>): string {
    if (!details || Object.keys(details).length === 0) {
        return 'Operational event recorded';
    }

    const parts: string[] = [];

    for (const [key, value] of Object.entries(details)) {
        if (SKIPPED_DETAIL_KEYS.has(key) || value === undefined || value === null) {
            continue;
        }
        if (typeof value === 'object') {
            continue;
        }
        const label = DETAIL_KEY_LABELS[key] || humanizeIdentifier(key);
        const formattedValue = formatScalarDetailValue(key, value);
        parts.push(`${label}: ${formattedValue}`);
    }

    if (Array.isArray(details.legs) && details.legs.length > 0) {
        const legText = (
            details.legs as Array<{ truckCode?: string; pallets?: number }>
        )
            .map((l) => (l.truckCode ? `${l.truckCode} (${l.pallets ?? 0} pallets)` : ''))
            .filter(Boolean)
            .join(', ');
        if (legText) parts.push(`Allocated Trucks: ${legText}`);
    }

    if (
        Array.isArray(details.rescueAllocations) &&
        details.rescueAllocations.length > 0
    ) {
        const rescueText = (
            details.rescueAllocations as Array<{
                truckCode?: string;
                pallets?: number;
                etaMinutes?: number;
            }>
        )
            .map((a) =>
                a.truckCode
                    ? `${a.truckCode} (${a.pallets ?? 0} pallets, ETA ${a.etaMinutes ?? 0} min)`
                    : '',
            )
            .filter(Boolean)
            .join(', ');
        if (rescueText) parts.push(`Rescue Trucks: ${rescueText}`);
    }

    return parts.length > 0 ? parts.join(' · ') : 'Operational event recorded';
}

/**
 * Automated UI Copy Audit Scanner:
 * Inspects visible text and tooltip copy and returns any developer/code-style token
 * violations (camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE enums, raw JSON, SQL, or HTTP routes).
 */
export function findDevTextViolations(text: string): string[] {
    if (!text) return [];
    const violations = new Set<string>();

    // 1. Raw JSON object/array dumps
    if (/\{\s*"[a-zA-Z0-9_]+"\s*:/.test(text)) {
        violations.add('Raw JSON object exposed');
    }

    // 2. SQL / DB / HTTP route jargon
    const forbiddenPhrases = [
        /\bSELECT\s+\.\.\.\s+FOR\s+UPDATE\b/i,
        /\bFOR\s+UPDATE\b/,
        /\bPOST\s+\/api\//i,
        /\bGET\s+\/api\//i,
        /\/api\/[a-z-]+/i,
        /\bX-Idempotent-Replay\b/i,
        /\bIdempotency-Key\b/,
        /\bHTTP\s+\d{3}\b/,
        /\b200\s+OK\b/,
        /\b201\s+CREATED\b/i,
        /\b409\s+Conflict\b/i,
        /\bbooked\s*<=\s*total\b/i,
    ];
    for (const pattern of forbiddenPhrases) {
        const m = text.match(pattern);
        if (m) violations.add(`Dev phrase: "${m[0]}"`);
    }

    // 3. Token-by-token scan for camelCase, PascalCase, snake_case, SCREAMING_SNAKE_CASE
    const allowedUpperTokens = new Set([
        'AI',
        'ETA',
        'ERP',
        'B2B',
        'KPI',
        'IOT',
        'MIN',
        'MAX',
        'UTC',
        'AM',
        'PM',
    ]);

    const tokens = text.split(/[\s,.;:()[\]/|"'“”‘’!?+·→✓✗]+/).filter(Boolean);
    for (const token of tokens) {
        // Allow standard fleet/hub/shipment codes like TRK-FRZ-01, HUB-DHK, SHP-1234, #550E8400, -20°C, 2–8°C, mRNA
        if (/^(TRK|HUB|SHP)-[A-Z0-9-]+$/.test(token)) continue;
        if (/^#[A-Z0-9]+$/.test(token)) continue;
        if (token === 'mRNA') continue;
        if (/[°%]/.test(token)) continue;

        // snake_case or SCREAMING_SNAKE_CASE
        if (/^[A-Za-z0-9]+_[A-Za-z0-9_]+$/.test(token)) {
            violations.add(`Snake-case token: "${token}"`);
            continue;
        }

        // camelCase (e.g., expectedVersion, availablePallets, tempZone)
        if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(token)) {
            violations.add(`CamelCase token: "${token}"`);
            continue;
        }

        // PascalCase multi-hump (e.g., ColdChain, CoolingIncident, IdempotencyKey, RescuePlan)
        if (/^[A-Z][a-z]+[A-Z][A-Za-z0-9]*$/.test(token)) {
            violations.add(`PascalCase token: "${token}"`);
            continue;
        }

        // Multi-letter ALL-CAPS enum/code words (4+ letters, excluding allowed acronyms)
        if (/^[A-Z]{4,}$/.test(token) && !allowedUpperTokens.has(token)) {
            violations.add(`All-caps code token: "${token}"`);
        }
    }

    return [...violations];
}
