import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import CookieService from '../../../services/cookie.service.ts';
import {
    IUserInterface,
    ILoginUserPayload
} from './userAuth.interface.ts';

export const ONBOARD_PAGE = {
    USER_INFO: 'USER_INFO',
    SETUP_ORGANAIZATION: 'SETUP_ORGANAIZATION',
};

const initialState = {
    data: {} as IUserInterface,
    isLoading: false,
    isLogin: false,
    isError: false,
    error: '',

    isMailSend: false,
    isTokenVerify: false,
    isResetSuccess: false,
    isSignUpSuccess: false,

    onBoard: {
        has: false,
        step: ONBOARD_PAGE.SETUP_ORGANAIZATION,
        isLoading: false,
        isSuccess: false,
    },
};

const userAuthSlice = createSlice({
    name: 'userAuth',
    initialState,
    reducers: {
        loginUser: (state, _action: PayloadAction<ILoginUserPayload>) => {
            state.isLoading = true;
        },
        loginUserSuccess: (state, action: PayloadAction<IUserInterface>) => {
            state.data = action.payload;
            state.isLoading = false;
            state.isLogin = true;
            state.isError = false;
            state.error = '';
        },
        loginUserFailed: (state) => {
            state.isLoading = false;
            state.isLogin = false;
            state.isError = true;
            state.data = {} as IUserInterface;
        },
        resetLoginUser: (state) => {
            state.isLoading = false;
            state.isError = false;
            state.isMailSend = false;
            state.isTokenVerify = false;
            state.isResetSuccess = false;
        },

        userLogOut: (state) => {
            state.data = {} as IUserInterface;
            state.isLogin = false;
            state.isError = false;
            state.error = '';
            CookieService.setCookie(import.meta.env.VITE_USER_ACCESS_TOKEN, '');
        }
    },
});

export const {
    loginUser,
    loginUserSuccess,
    loginUserFailed,
    resetLoginUser,

    userLogOut
} = userAuthSlice.actions;

export default userAuthSlice.reducer;
