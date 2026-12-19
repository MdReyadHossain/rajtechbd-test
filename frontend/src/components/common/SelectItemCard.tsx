import { styled } from '@mui/material/styles';
import { Box, Typography } from 'convertupleads-theme';
import React from 'react';

const BoxStyle = styled(Box)(({ theme }) => ({
    width: 348,
    padding: '24px',
    cursor: 'pointer',
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: theme.palette.action.disabled,
    transition: 'all 0.4s',
    '&:hover': {
        borderColor: theme.palette.action.disabled,
        backgroundColor: '#F5F8FE',
    },
    '& > img': {
        width: '100%',
    },
}));

interface Props {
    image?: string;
    title?: string;
    description?: string;
    onClick: () => void;
}

const SelectItemCard: React.FC<Props> = ({ image, title, description, onClick }) => {
    return (
        <BoxStyle onClick={onClick}>
            <Box sx={{ display: 'grid', placeItems: 'center', height: '235px' }}>{image && <img src={image} alt='' />}</Box>
            <Box pt={1}>
                <Typography sx={{ textAlign: 'center', p: 1 }} variant={'h5'} color={'text.main'}>
                    {title}
                </Typography>
                <Typography sx={{ textAlign: 'center', p: 1 }} variant={'body1'} color={'text.primary'}>
                    {description}
                </Typography>
            </Box>
        </BoxStyle>
    );
};

export default SelectItemCard;
