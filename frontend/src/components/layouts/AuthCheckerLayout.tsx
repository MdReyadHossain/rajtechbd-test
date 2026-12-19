import React from 'react';
import CircleLoader from '../../assets/global/Loader/CircleLoader';
import useAuthCheck from '../../hooks/useAuthCheck';

// -----------------------------------------------
// ## check auth info
// ## user auth verify
// ## refactor auth cookie storage
// ## until global Loader showing
// ------------------------------------------------
interface Props {
    children: React.ReactNode;
}

const AuthCheckerLayout: React.FC<Props> = ({ children }) => {
    const hasCheckedUserAuth = useAuthCheck();

    if (hasCheckedUserAuth) {
        return children;
    } else {
        return <CircleLoader />;
    }
};

export default AuthCheckerLayout;
