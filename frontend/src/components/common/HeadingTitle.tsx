import React from 'react';
import { Typography, useMediaQuery, useTheme } from '@mui/material';

interface Props {
    title?: string;
}

const HeadingTitle: React.FC<Props> = ({ title }) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
    return (
        <>
            <Typography variant={isMobile ? 'h4' : 'h2'} mr={1.5} color={'text.secondary'} component={'span'}>
                {title}
            </Typography>
        </>
    );
};

export default HeadingTitle;
