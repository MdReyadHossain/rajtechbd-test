import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, interval, map, merge, of } from 'rxjs';

export type ColdChainEventType =
    | 'CONNECTED'
    | 'HEARTBEAT'
    | 'CAPACITY_UPDATED'
    | 'BOOKING_CONFIRMED'
    | 'INCIDENT_CREATED'
    | 'INCIDENT_RESOLVED'
    | 'AUDIT_LOG_CREATED'
    | 'SYSTEM_RESET';

export interface ColdChainSsePayload {
    eventType: ColdChainEventType;
    timestamp: string;
    data: Record<string, unknown>;
}

@Injectable()
export class EventsService {
    private readonly eventsSubject = new Subject<MessageEvent>();

    emit(eventType: ColdChainEventType, data: Record<string, unknown> = {}): void {
        const payload: ColdChainSsePayload = {
            eventType,
            timestamp: new Date().toISOString(),
            data,
        };

        this.eventsSubject.next({
            type: eventType,
            data: payload,
        });
    }

    getStream(): Observable<MessageEvent> {
        const connected$ = of<MessageEvent>({
            type: 'CONNECTED',
            data: {
                eventType: 'CONNECTED',
                timestamp: new Date().toISOString(),
                data: { status: 'connected' },
            },
        });

        const heartbeat$ = interval(25000).pipe(
            map<number, MessageEvent>(() => ({
                type: 'HEARTBEAT',
                data: {
                    eventType: 'HEARTBEAT',
                    timestamp: new Date().toISOString(),
                    data: { status: 'alive' },
                },
            })),
        );

        return merge(connected$, this.eventsSubject.asObservable(), heartbeat$);
    }
}
