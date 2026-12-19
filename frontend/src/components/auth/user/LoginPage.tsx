import SeoHead from '../../common/SeoHead.js';
import AuthLayout from '../../layouts/AuthLayout.js';
import Login from './Login.js';

const LoginPage = () => {
    return (
        <>
            <SeoHead title='User - Sign in' />
            <AuthLayout>
                <Login />
            </AuthLayout>
        </>
    );
};

export default LoginPage;
