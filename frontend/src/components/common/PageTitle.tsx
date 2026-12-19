import React from 'react';
import { Box, Typography } from 'convertupleads-theme';

interface Props {
    title: string;
    subTitle?: string;
    mb?: any;
    subTitleMb?: number;
    variant?: any;
}

const PageTitle: React.FC<Props> = ({ title, subTitle = '', mb = '3', subTitleMb = '', variant = 'h5' }) => {
    return (
        <Box sx={{ mb: mb }}>
            <Typography variant={variant}>{title}</Typography>
            {subTitle && (
                <Typography variant={'body1'} sx={{ m: subTitleMb }}>
                    {subTitle}
                </Typography>
            )}
        </Box>
    );
};

export default PageTitle;
