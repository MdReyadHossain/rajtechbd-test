import LoginPage from '../components/auth/user/LoginPage.tsx';
import Externals from '../components/layouts/Externals.tsx';
import RootLayout from '../components/layouts/RootLayout.tsx';
import { pageRoutes } from '../helpers/constant/pageRoutes.ts';

const userAuthRoutes = [
    {
        path: '/',
        element: <RootLayout />,
        children: [
            {
                path: pageRoutes.userDashboard.path,
                element: (
                    <Externals>
                        <LoginPage />
                    </Externals>
                ),
            }
        ],
    }
];

export default userAuthRoutes;
