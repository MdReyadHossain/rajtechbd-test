import {
    ApiCallResult,
    BookingResponseBody,
    CreateBookingPayload,
} from '../../../types/coldchain.types';

export interface ICreateBookingActionPayload {
    idempotencyKey: string;
    payload: CreateBookingPayload;
}

export interface IBookingsState {
    createBooking: {
        result: ApiCallResult<BookingResponseBody> | null;
        lastKey: string | null;
        isLoading: boolean;
        isSuccess: boolean;
        isError: boolean;
        errorMessage: string;
    };
}
