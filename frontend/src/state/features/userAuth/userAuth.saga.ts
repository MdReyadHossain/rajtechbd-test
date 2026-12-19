import { PayloadAction } from '@reduxjs/toolkit';
import { takeEvery } from 'redux-saga/effects';
import { all, call, delay, put } from 'typed-redux-saga';
import { RESPONSE_LOADING_TIME } from '../../../helpers/constant/coreConstant.ts';
import CookieService from '../../../services/cookie.service.ts';
import { ILoginUserPayload } from './userAuth.interface.ts';
import { loginUserFailed, loginUserSuccess } from './userAuth.slice.ts';
import { showErrorSnackbar } from '../snackbar/snackbarSlice.ts';
import UserAuthService from '../../../services/userAuth.service.ts';

function* userAuthWatcher() {
    yield takeEvery('userAuth/loginUser', loginUserSaga);
}

function* loginUserSaga(action: PayloadAction<ILoginUserPayload>) {
    try {
        const response = yield* call(UserAuthService.loginUser, action.payload);

        if (response.status && response.data?.token) {
            CookieService.setCookie(
                import.meta.env.VITE_USER_ACCESS_TOKEN,
                response.data.token,
                import.meta.env.VITE_ACCESS_TOKEN_VALIDITY
            );

            yield delay(RESPONSE_LOADING_TIME);
            yield put(loginUserSuccess(response?.data?.user));
        } else {
            yield put(loginUserFailed());
        }
    } catch (err) {
        console.log('Error: ', err);
        yield put(showErrorSnackbar('Internal service error!'));
    }
}

export default function* userAuthSaga() {
    yield all([userAuthWatcher()]);
}
