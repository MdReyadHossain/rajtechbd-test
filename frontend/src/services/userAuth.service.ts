import {
    ILoginUserPayload,
    ILoginUserResponse,
} from '../state/features/userAuth/userAuth.interface.ts';
import httpRequestAuth from './api/httpRequestAuth.ts';

class UserAuthService {
    loginUser(body: ILoginUserPayload) {
        return httpRequestAuth.post<ILoginUserResponse>('user/login', body);
    }
}

export default new UserAuthService();
