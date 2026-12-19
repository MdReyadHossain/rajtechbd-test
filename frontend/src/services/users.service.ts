import httpRequestAuth from './api/httpRequestAuth';

class UsersService {
    getUsersData(params: any) {
        return httpRequestAuth.get('user/list/by/search', params);
    }

    getAllUsersListData(params: any) {
        return httpRequestAuth.get('user/list/by/search', params);
    }
}

export default new UsersService();
