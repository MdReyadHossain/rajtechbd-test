import { Box, Stack } from 'convertupleads-theme';
import React from 'react';
import { useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import CircleLoader from '../../assets/global/Loader/CircleLoader.tsx';
import { selectUserAuthIsLogin } from '../../state/features/userAuth/userAuth.selector.ts';
import Sidebar from '../sidebar/Sidebar.tsx';
import AuthCheckerLayout from './AuthCheckerLayout.tsx';
import PrivateLayout from './PrivateLayout.tsx';

const RootLayout: React.FC = () => {
    // const location = useLocation();
    const isLogin = useSelector(selectUserAuthIsLogin);

    return (
        <AuthCheckerLayout>
            <PrivateLayout>
                <Stack direction={'row'} sx={{ height: '100vh', overflow: 'hidden' }}>
                    <Sidebar />
                    {/* {location.pathname.startsWith('/em/dashboard/settings') && <SettingSidebar />} */}
                    <Box sx={{ flex: 1, overflowY: 'auto', py: 2, px: 3 }}>{!isLogin ? <CircleLoader /> : <Outlet />}</Box>
                </Stack>
            </PrivateLayout>
        </AuthCheckerLayout>
    );
};

export default RootLayout;
