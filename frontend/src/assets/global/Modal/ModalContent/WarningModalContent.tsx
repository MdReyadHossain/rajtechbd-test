import React from 'react';
import { Box, Button, Stack, Typography } from 'convertupleads-theme';
import { WarningAmber } from '@mui/icons-material';

interface Props {
    title: string;
    subTitle?: string;
    description?: string;
    buttonName?: string;
    buttonColor?: any;
    buttonSize?: any;
    disabled?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

const WarningModalContent: React.FC<Props> = ({
    title = 'Warning',
    subTitle = '',
    description,
    buttonName = 'Delete',
    buttonColor = 'primary',
    buttonSize = 'medium',
    disabled,
    onConfirm,
    onClose,
}) => {
    return (
        <Box>
            <WarningAmber sx={{ fontSize: '72px' }} color={'warning'} />
            <Typography variant={'h5'} color={'text.primary'} sx={{ pt: 1 }}>
                {title}
            </Typography>
            <Typography variant={'body1'} color={'text.primary'} fontWeight={500} sx={{ pt: 1, pb: 1 }}>
                {subTitle}
            </Typography>
            <Typography variant={'body1'} sx={{ lineHeight: '24px' }}>
                {description}
            </Typography>
            <Stack direction={'row'} alignItems={'center'} justifyContent={'flex-end'} spacing={2} sx={{ mt: 3 }}>
                <Button variant='tonal' onClick={onClose} size={buttonSize} color={'inherit'}>
                    Cancel
                </Button>
                <Button disabled={disabled} size={buttonSize} variant='contained' color={buttonColor} onClick={onConfirm}>
                    {buttonName}
                </Button>
            </Stack>
        </Box>
    );
};

export default WarningModalContent;
