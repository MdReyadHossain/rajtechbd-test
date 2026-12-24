import { firstValueFrom, take, toArray } from 'rxjs';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

describe('EventsController', () => {
    it('exposes live SSE stream emitting CONNECTED immediately and forwarding domain events', async () => {
        const eventsService = new EventsService();
        const controller = new EventsController(eventsService);

        const stream$ = controller.stream();
        const collectPromise = firstValueFrom(stream$.pipe(take(2), toArray()));

        eventsService.emit('CAPACITY_UPDATED', { truckCode: 'TRK-FRZ-01' });

        const events = await collectPromise;

        expect(events).toHaveLength(2);
        expect(events[0]).toEqual(
            expect.objectContaining({
                type: 'CONNECTED',
            }),
        );
        expect(events[1]).toEqual(
            expect.objectContaining({
                type: 'CAPACITY_UPDATED',
            }),
        );
    });
});
