import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../services/api/httpRequest';

export type SseConnectionState = 'connecting' | 'connected' | 'disconnected';

const STREAM_EVENT_TYPES = [
    'CONNECTED',
    'HEARTBEAT',
    'CAPACITY_UPDATED',
    'BOOKING_CONFIRMED',
    'INCIDENT_CREATED',
    'INCIDENT_RESOLVED',
    'AUDIT_LOG_CREATED',
    'SYSTEM_RESET',
] as const;

export function useSseStream(onDomainEvent: (eventType: string) => void) {
    const [connectionState, setConnectionState] =
        useState<SseConnectionState>('connecting');
    const [lastEventAt, setLastEventAt] = useState<string | null>(null);
    const callbackRef = useRef(onDomainEvent);
    callbackRef.current = onDomainEvent;

    useEffect(() => {
        const base = API_BASE_URL.endsWith('/')
            ? API_BASE_URL.slice(0, -1)
            : API_BASE_URL;
        const streamUrl = `${base}/events/stream`;

        let debounceTimer: number | null = null;
        const es = new EventSource(streamUrl);

        es.onopen = () => {
            setConnectionState('connected');
        };

        es.onerror = () => {
            setConnectionState('disconnected');
        };

        const handleEvent = (eventType: string) => () => {
            setConnectionState('connected');
            setLastEventAt(new Date().toISOString());

            if (eventType === 'CONNECTED' || eventType === 'HEARTBEAT') {
                return;
            }

            if (debounceTimer !== null) {
                window.clearTimeout(debounceTimer);
            }
            debounceTimer = window.setTimeout(() => {
                callbackRef.current(eventType);
            }, 120);
        };

        const listeners = STREAM_EVENT_TYPES.map((type) => {
            const listener = handleEvent(type);
            es.addEventListener(type, listener);
            return { type, listener };
        });

        return () => {
            if (debounceTimer !== null) {
                window.clearTimeout(debounceTimer);
            }
            for (const { type, listener } of listeners) {
                es.removeEventListener(type, listener);
            }
            es.close();
        };
    }, []);

    return { connectionState, lastEventAt };
}
