import React from 'react';
import { Box, styled, Typography } from 'convertupleads-theme';

const BoxStyled = styled(Box)(() => ({
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'column',
    height: '100%',
    marginTop: '16px',
}));

interface Props {
    title?: string;
    description?: string;
}

const NoDataFoundPage: React.FC<Props> = ({ title, description }) => {
    return (
        <BoxStyled>
            <Typography variant={'h5'}>{title}</Typography>
            <Typography variant={'body2'}>{description}</Typography>
        </BoxStyled>
    );
};

export default NoDataFoundPage;
