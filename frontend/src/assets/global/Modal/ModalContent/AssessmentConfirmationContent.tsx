import { AssignmentTurnedIn } from '@mui/icons-material';
import { Box, Button, Stack, Typography } from '@mui/material';
import React from 'react';

interface Props {
    title: string;
    subTitle: string;
    description?: string;
    buttonName: 'Confirm';
    onConfirm: () => void;
    onClose: () => void;
    isLoading?: boolean;
}

const AssessmentConfirmationContent: React.FC<Props> = ({
    title = 'Confirm',
    subTitle,
    description,
    buttonName,
    onConfirm,
    onClose,
    isLoading = false,
}) => {
    return (
        <Box>
            <AssignmentTurnedIn sx={{ fontSize: '72px' }} color={'warning'} />
            <Typography variant={'h3'} color={'text.primary'} sx={{ pt: 1 }}>
                {title}
            </Typography>
            <Typography variant={'subtitle1'} color={'text.primary'} fontWeight={500} sx={{ pt: 1, pb: 1 }}>
                {subTitle}
            </Typography>
            <Typography variant={'body2'} sx={{ whiteSpace: 'pre-wrap' }} fontWeight={500} lineHeight={'20px'}>
                {description}
            </Typography>
            <Stack direction={'row'} alignItems={'center'} justifyContent={'flex-end'} spacing={2} sx={{ mt: 3 }}>
                <Button size='small' variant='text' onClick={onClose}>
                    Cancel
                </Button>
                <Button disabled={isLoading} size='small' variant='contained' onClick={onConfirm}>
                    {buttonName}
                </Button>
            </Stack>
        </Box>
    );
};

export default AssessmentConfirmationContent;
