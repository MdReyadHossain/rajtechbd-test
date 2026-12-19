import React from 'react';
import { useDispatch } from 'react-redux';
import { userLogOut } from './state/features/userAuth/userAuth.slice';
import { pageRoutes } from './helpers/constant/pageRoutes';

interface IProps {
    children: React.ReactNode;
}

const MainAppProvider: React.FC<IProps> = ({ children }) => {
    const dispatch = useDispatch();

    // ## global logout function
    (window as any).userLogOut = () => {
        location.replace(pageRoutes.userLogin.path);
        dispatch(userLogOut());
    };

    return children;
};

export default MainAppProvider;
