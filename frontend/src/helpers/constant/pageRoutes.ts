interface Item {
    path: string;
    key?: number;
}

export interface IPageRoutes {
    [key: string]: Item;
}

export const pageRoutes = {
    userLogin: {
        path: '/user/login',
    },
    userSignup: {
        path: '/user/signup',
    },
    userDashboard: {
        path: '/user/dashboard',
    }
}