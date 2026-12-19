import { debounce, takeLatest } from 'redux-saga/effects';
import { all, call, delay, put } from 'typed-redux-saga';
import { RESPONSE_LOADING_TIME } from '../../../helpers/constant/coreConstant';
import usersService from '../../../services/users.service';
import { getAllUsersLisFailed, getAllUsersLisSuccess, getUsersDataFailed, getUsersDataSuccess } from './usersSlice';
import { showSuccessSnackbar } from '../snackbar/snackbarSlice';

function* usersWatcher() {
    yield debounce(500, 'users/getUsersData', getUsersDataSaga);
    yield takeLatest('users/getAllUsersLisData', getAllUsersListDataSaga);
}

function* getUsersDataSaga(action: any) {
    try {
        const responseData = yield* call(usersService.getUsersData, action.payload);
        yield delay(RESPONSE_LOADING_TIME);

        const response = { success: true, data: responseData, message: '' };

        if (response?.success) {
            yield put(getUsersDataSuccess(response.data));
        } else {
            yield put(getUsersDataFailed(response?.message));
            yield put(showSuccessSnackbar(response?.message));
        }
    } catch (err) {
        console.log('Error: ', err);
    }
}

function* getAllUsersListDataSaga(action: any) {
    try {
        const responseData = yield* call(usersService.getAllUsersListData, action.payload);

        const response = { success: true, data: responseData, message: '' };

        if (response.success) {
            yield put(getAllUsersLisSuccess(response.data));
        } else {
            yield put(getAllUsersLisFailed(response.message));
        }
    } catch (err) {
        console.log('Error: ', err);
    }
}

export default function* usersSaga() {
    yield all([usersWatcher()]);
}
