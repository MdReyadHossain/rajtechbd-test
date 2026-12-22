import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ApiCallResult, BookingResponseBody } from '../../../types/coldchain.types';
import { IBookingsState, ICreateBookingActionPayload } from './bookings.interface';

const initialState: IBookingsState = {
    createBooking: {
        result: null,
        lastKey: null,
        isLoading: false,
        isSuccess: false,
        isError: false,
        errorMessage: '',
    },
};

const bookingsSlice = createSlice({
    name: 'bookings',
    initialState,
    reducers: {
        // Create Booking API (base, success, failed, reset)
        createBooking: (
            state,
            action: PayloadAction<ICreateBookingActionPayload>,
        ) => {
            state.createBooking.isLoading = true;
            state.createBooking.isError = false;
            state.createBooking.isSuccess = false;
            state.createBooking.errorMessage = '';
            state.createBooking.lastKey = action.payload.idempotencyKey;
        },
        createBookingSuccess: (
            state,
            action: PayloadAction<ApiCallResult<BookingResponseBody>>,
        ) => {
            state.createBooking.result = action.payload;
            state.createBooking.isLoading = false;
            state.createBooking.isSuccess = true;
            state.createBooking.isError = false;
        },
        createBookingFailed: (
            state,
            action: PayloadAction<{
                result?: ApiCallResult<BookingResponseBody>;
                message: string;
            }>,
        ) => {
            state.createBooking.result = action.payload.result ?? null;
            state.createBooking.isLoading = false;
            state.createBooking.isSuccess = false;
            state.createBooking.isError = true;
            state.createBooking.errorMessage = action.payload.message;
        },
        resetCreateBooking: (state) => {
            state.createBooking.result = null;
            state.createBooking.isLoading = false;
            state.createBooking.isSuccess = false;
            state.createBooking.isError = false;
            state.createBooking.errorMessage = '';
        },
    },
});

export const {
    createBooking,
    createBookingSuccess,
    createBookingFailed,
    resetCreateBooking,
} = bookingsSlice.actions;

export default bookingsSlice.reducer;
