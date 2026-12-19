import LoginPage from '../components/auth/user/LoginPage.tsx';
import SignUpPage from '../components/auth/user/SignUpPage.tsx';
import AuthPageLayout from '../components/layouts/AuthPageLayout.tsx';
import Externals from '../components/layouts/Externals.tsx';
import { pageRoutes } from '../helpers/constant/pageRoutes.ts';

const publicRoutes = [
    {
        path: '/',
        element: <AuthPageLayout />,
        children: [
            {
                path: '/',
                element: (
                    <Externals>
                        <LoginPage />
                    </Externals>
                ),
            },
            {
                path: pageRoutes.userLogin.path,
                element: (
                    <Externals>
                        <LoginPage />
                    </Externals>
                ),
            },
            {
                path: pageRoutes.userSignup.path,
                element: (
                    <Externals>
                        <SignUpPage />
                    </Externals>
                ),
            }
        ],
    }
];

export default publicRoutes;
