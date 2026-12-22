import { PayloadAction } from '@reduxjs/toolkit';
import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import BookingsService from '../../../services/bookings.service';
import { getAuditLogList } from '../audit/audit.slice';
import { getTruckList } from '../fleet/fleet.slice';
import {
    showErrorSnackbar,
    showInfoSnackbar,
    showSuccessSnackbar,
} from '../snackbar/snackbar.slice';
import { ICreateBookingActionPayload } from './bookings.interface';
import { createBookingFailed, createBookingSuccess } from './bookings.slice';

function* createBookingSaga(action: PayloadAction<ICreateBookingActionPayload>) {
    try {
        const res = yield* call(
            BookingsService.createBooking,
            action.payload.idempotencyKey,
            action.payload.payload,
        );

        if (res.status === 201) {
            yield* put(createBookingSuccess(res));
            if (res.isIdempotentReplay) {
                yield* put(
                    showInfoSnackbar({
                        title: 'Idempotent Booking Replayed',
                        message: res.data.message,
                        badge: 'IDEMPOTENT REPLAY',
                    }),
                );
            } else {
                yield* put(
                    showSuccessSnackbar({
                        title: 'Booking Confirmed',
                        message: res.data.message,
                        badge: '201 CREATED',
                    }),
                );
            }
        } else {
            yield* put(
                createBookingFailed({
                    result: res,
                    message: res.data?.message || `Booking rejected (HTTP ${res.status})`,
                }),
            );
            yield* put(
                showErrorSnackbar({
                    title: `Booking Rejected (HTTP ${res.status})`,
                    message: res.data?.message || 'Booking could not be completed',
                    badge: res.data?.rolledBack ? 'ATOMIC ROLLBACK' : res.data?.reasonCode,
                }),
            );
        }

        yield* put(getTruckList());
        yield* put(getAuditLogList(undefined));
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to create booking';
        yield* put(createBookingFailed({ message }));
        yield* put(showErrorSnackbar({ title: 'Booking Error', message }));
    }
}

function* bookingsWatcher() {
    yield takeLatest('bookings/createBooking', createBookingSaga);
}

export default function* bookingsSaga() {
    yield* all([bookingsWatcher()]);
}
