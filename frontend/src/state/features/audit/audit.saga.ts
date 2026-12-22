import { PayloadAction } from '@reduxjs/toolkit';
import { takeLatest } from 'redux-saga/effects';
import { all, call, put } from 'typed-redux-saga';
import AuditService from '../../../services/audit.service';
import { showErrorSnackbar } from '../snackbar/snackbar.slice';
import { IAuditListPayload } from './audit.interface';
import { getAuditLogListFailed, getAuditLogListSuccess } from './audit.slice';

function* getAuditLogListSaga(
    action: PayloadAction<IAuditListPayload | undefined>,
) {
    try {
        const logs = yield* call(AuditService.getAuditLogs, action.payload);
        yield* put(getAuditLogListSuccess(logs));
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Failed to fetch immutable audit trail';
        yield* put(getAuditLogListFailed(message));
        yield* put(showErrorSnackbar({ title: 'Audit Sync Error', message }));
    }
}

function* auditWatcher() {
    yield takeLatest('audit/getAuditLogList', getAuditLogListSaga);
}

export default function* auditSaga() {
    yield* all([auditWatcher()]);
}
