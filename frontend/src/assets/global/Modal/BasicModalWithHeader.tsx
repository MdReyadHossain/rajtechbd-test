import React from 'react';
import { Box, Divider, Fade, Modal, Paper, Stack, styled, Typography } from 'convertupleads-theme';
import IconButton from '@mui/material/IconButton';
import { Close } from '@mui/icons-material';

const PaperStyle = styled(Paper)(({ theme }) => ({
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    bgcolor: 'background.paper',
    boxShadow: theme.shadows[24],
}));

interface Props {
    title: string;
    subTitle?: string;
    description?: string;
    buttonName?: string;
    onConfirm?: () => void;
    open: boolean;
    onClose: () => void;
    width?: any;
    height?: number | string;
    autoScroll?: boolean;
    disableOutSideClick?: boolean;
    titleSpacingTop?: number;
    titleSpacingBottom?: number;
    children?: React.ReactNode;
}

const BasicModalWithHeader: React.FC<Props> = ({
    title = '',
    open = false,
    onClose,
    width = 700,
    height = 'auto',
    autoScroll = false,
    disableOutSideClick = false,
    titleSpacingTop = 2,
    titleSpacingBottom = 1,
    children,
    ...rest
}) => {
    return (
        <React.Fragment>
            <Modal
                open={open}
                onClose={!disableOutSideClick ? onClose : () => {}}
                aria-labelledby='modal-modal-title'
                aria-describedby='modal-modal-description'
                {...rest}
            >
                <Fade in={open}>
                    <PaperStyle sx={{ width: width, height: height }}>
                        {title && (
                            <>
                                <Stack
                                    direction={'row'}
                                    justifyContent='space-between'
                                    alignContent='center'
                                    sx={{ px: 3, pt: titleSpacingTop, pb: titleSpacingBottom }}
                                >
                                    <Typography variant='h5' color='text.primary'>
                                        {title}
                                    </Typography>
                                    <IconButton color={'error'} onClick={onClose}>
                                        <Close fontSize={'medium'} />
                                    </IconButton>
                                </Stack>
                                <Divider />
                            </>
                        )}
                        {!title && (
                            <IconButton color={'error'} onClick={onClose} sx={{ float: 'right' }}>
                                <Close fontSize={'medium'} />
                            </IconButton>
                        )}
                        <Box
                            sx={{
                                p: 3,
                                maxHeight: 'calc(100vh - 100px)',
                                overflowY: autoScroll ? 'auto' : 'unset',
                                height: '100%',
                            }}
                        >
                            {children}
                        </Box>
                    </PaperStyle>
                </Fade>
            </Modal>
        </React.Fragment>
    );
};

export default BasicModalWithHeader;
