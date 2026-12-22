import { RootState } from '../../store';

export const selectBookingsState = (state: RootState) => state.bookings;
export const selectCreateBookingState = (state: RootState) =>
    state.bookings.createBooking;
export const selectCreateBookingResult = (state: RootState) =>
    state.bookings.createBooking.result;
export const selectCreateBookingLoading = (state: RootState) =>
    state.bookings.createBooking.isLoading;
export const selectLastBookingIdempotencyKey = (state: RootState) =>
    state.bookings.createBooking.lastKey;
