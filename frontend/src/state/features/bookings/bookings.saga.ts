import { PayloadAction } from '@reduxjs/toolkit';
import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import BookingsService from '../../../services/bookings.service';
import {
    formatReasonBadge,
    sanitizeMessageText,
} from '../../../utils/uiFormatters';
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
                        title: 'Duplicate Request Replayed',
                        message: sanitizeMessageText(res.data.message),
                        badge: 'Safe Replay',
                    }),
                );
            } else {
                yield* put(
                    showSuccessSnackbar({
                        title: 'Booking Confirmed',
                        message: sanitizeMessageText(res.data.message),
                        badge: 'Confirmed',
                    }),
                );
            }
        } else {
            const cleanMessage = sanitizeMessageText(
                res.data?.message || 'Booking could not be completed',
            );
            yield* put(
                createBookingFailed({
                    result: res,
                    message: cleanMessage,
                }),
            );
            yield* put(
                showErrorSnackbar({
                    title: 'Booking Rejected',
                    message: cleanMessage,
                    badge: res.data?.rolledBack
                        ? 'Atomic Rollback'
                        : formatReasonBadge(res.data?.reasonCode),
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
