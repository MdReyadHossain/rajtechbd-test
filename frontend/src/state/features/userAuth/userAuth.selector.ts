import { USER_ROLE__ADMIN } from '../../../helpers/constant/coreConstant.ts';
import { RootState } from '../../store.ts';

export const selectUserAuthState = (state: RootState) => state.userAuth;
export const selectUserAuthData = (state: RootState) => state.userAuth.data;
export const selectUserAuthIsLogin = (state: RootState) => state.userAuth.isLogin;
export const selectUserOnboard = (state: RootState) => state.userAuth.onBoard;

export const selectUserIsAdmin = (state: RootState) => state.userAuth.data.status === USER_ROLE__ADMIN;