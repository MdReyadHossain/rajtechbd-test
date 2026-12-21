import { Body, Controller, Headers, Post, Res } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { BookingResponseBody, BookingsService } from './bookings.service';
import { CreateBookingDto } from './DTOs/create-booking.dto';

@ApiTags('bookings')
@Controller('api/bookings')
export class BookingsController {
    constructor(private readonly bookingsService: BookingsService) {}

    @Post()
    @ApiOperation({
        summary: 'Create single-truck or atomic multi-truck split-shipment pallet booking',
    })
    @ApiHeader({
        name: 'Idempotency-Key',
        description: 'Unique idempotency key for deduplicating retries (or provide idempotencyKey in body)',
        required: true,
    })
    @ApiResponse({ status: 201, description: 'Booking confirmed atomically' })
    @ApiResponse({ status: 409, description: 'Capacity conflict, inactive truck, or in-flight duplicate key' })
    @ApiResponse({ status: 422, description: 'Temperature zone mismatch or invalid truck leg' })
    async createBooking(
        @Headers('idempotency-key') headerKey: string | undefined,
        @Body() dto: CreateBookingDto,
        @Res({ passthrough: true }) res: Response,
    ): Promise<BookingResponseBody> {
        const effectiveKey = headerKey?.trim() || dto.idempotencyKey?.trim() || '';
        const result = await this.bookingsService.createBooking(effectiveKey, dto);

        if (result.replayed) {
            res.setHeader('X-Idempotent-Replay', 'true');
        }
        res.status(result.statusCode);
        return result.body;
    }
}
