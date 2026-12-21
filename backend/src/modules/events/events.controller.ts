import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('api/events')
export class EventsController {
    constructor(private readonly eventsService: EventsService) {}

    @Sse('stream')
    @ApiOperation({
        summary: 'Server-Sent Events (SSE) stream for live Operations Console updates',
    })
    stream(): Observable<MessageEvent> {
        return this.eventsService.getStream();
    }
}
