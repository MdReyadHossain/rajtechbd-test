import SeoHead from '../../common/SeoHead.tsx';
import AuthLayout from '../../layouts/AuthLayout.tsx';
import SignUp from './SignUp.tsx';

const SignUpPage = () => {
    return (
        <>
            <SeoHead title='User - SignUp' />
            <AuthLayout>
                <SignUp />
            </AuthLayout>
        </>
    );
};

export default SignUpPage;
