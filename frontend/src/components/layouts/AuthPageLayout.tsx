import { Box, Grid, useMediaQuery, useTheme } from 'convertupleads-theme';
import React from 'react';
import { Outlet } from 'react-router-dom';
import LogoWhite from '../auth/LogoWhite.tsx';

const AuthPageLayout: React.FC = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('lg'));

    return (
        <Grid container spacing={0}>
            {!isMobile && (
                <Grid item sm={12} md={6}>
                    <Box sx={{ bgcolor: 'primary.main' }}>
                        <Box sx={{ pl: 10, pt: 5 }}>
                            <LogoWhite linkable={false} width={'120px'} />
                        </Box>
                    </Box>
                </Grid>
            )}
            <Grid
                item
                sm={12}
                md={12}
                lg={6}
                sx={{
                    m: { lg: '', xs: '0 auto', sm: '0 auto' },
                    width: { lg: '100%', sm: '100%', md: '100%', xs: '100%' },
                }}
            >
                <Box sx={{ backgroundColor: '#fff', height: '100vh', overflow: 'auto', px: 3 }}>
                    <Outlet />
                </Box>
            </Grid>
        </Grid>
    );
};

export default AuthPageLayout;
