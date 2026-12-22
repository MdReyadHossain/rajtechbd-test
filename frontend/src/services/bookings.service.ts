import {
    ApiCallResult,
    BookingResponseBody,
    CreateBookingPayload,
} from '../types/coldchain.types';
import httpRequest from './api/httpRequest';

export const BookingsService = {
    createBooking(
        idempotencyKey: string,
        payload: CreateBookingPayload,
    ): Promise<ApiCallResult<BookingResponseBody>> {
        return httpRequest.postWithMeta<BookingResponseBody>('/bookings', payload, {
            'Idempotency-Key': idempotencyKey,
        });
    },
};

export default BookingsService;
