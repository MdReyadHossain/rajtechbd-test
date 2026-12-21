import { take } from 'rxjs/operators';
import { EventsService } from './events.service';

describe('EventsService', () => {
    it('emits initial CONNECTED event and broadcasts domain events over SSE stream', (done) => {
        const service = new EventsService();
        const received: Array<{ type?: string; data: unknown }> = [];

        service
            .getStream()
            .pipe(take(3))
            .subscribe({
                next: (msg) => {
                    received.push(msg as { type?: string; data: unknown });
                },
                complete: () => {
                    expect(received).toHaveLength(3);
                    expect(received[0].type).toBe('CONNECTED');
                    expect(received[1].type).toBe('INCIDENT_CREATED');
                    expect(received[2].type).toBe('INCIDENT_RESOLVED');
                    done();
                },
            });

        service.emit('INCIDENT_CREATED', { incidentId: 'inc-1' });
        service.emit('INCIDENT_RESOLVED', { incidentId: 'inc-1', version: 2 });
    });
});
