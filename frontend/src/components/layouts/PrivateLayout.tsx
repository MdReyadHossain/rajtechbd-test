import { Box, styled } from '@mui/material';
import React, { useEffect, useState } from 'react';
import CircleLoader from '../../assets/global/Loader/CircleLoader.tsx';
import cookieService from '../../services/cookie.service.ts';

const Container = styled(Box)(() => ({
    position: 'fixed',
    height: '100%',
    width: '100%',
    overflowY: 'auto',
}));

interface Props {
    children: React.ReactNode;
}

const PrivateLayout: React.FC<Props> = ({ children }) => {
    const [isHasAuth, setHasAuth] = useState(false);

    useEffect(() => {
        const isHasAuth = cookieService.checkCookie(import.meta.env.VITE_EMPLOYER_ACCESS_TOKEN);

        if (!isHasAuth) {
            if ((window as any).userLogOut) {
                (window as any).userLogOut();
            }
        } else {
            setHasAuth(true);
        }
    }, []);

    if (!isHasAuth) return <CircleLoader />;
    return <Container>{children}</Container>;
};

export default PrivateLayout;
