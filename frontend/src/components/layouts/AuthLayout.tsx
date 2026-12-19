import React from 'react';
import AuthCheckerLayout from './AuthCheckerLayout';

interface Props {
    children: React.ReactNode;
}

const AuthLayout: React.FC<Props> = ({ children }) => {
    return <AuthCheckerLayout>{children}</AuthCheckerLayout>;
};

export default AuthLayout;
