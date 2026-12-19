import { put, takeEvery } from 'redux-saga/effects';
import { all, call } from 'typed-redux-saga';
import fontService from '../../../services/font.service';
import { fetchFontsSuccess } from './fontSlice';

function* fontWatcher() {
    yield takeEvery('font/fetchFonts', fetchFonts);
}

function* fetchFonts() {
    try {
        const response = yield* call(fontService.getPopularGoogleFonts);
        yield put(fetchFontsSuccess(response.data));
    } catch (error) {
        console.log('err', error);
    }
}
export default function* fontSaga() {
    yield all([fontWatcher()]);
}
