import { Close } from '@mui/icons-material';
import { Backdrop, Box, Modal, Paper, Stack, styled } from '@mui/material';
import IconButton from '@mui/material/IconButton';
import React from 'react';

const PaperStyle = styled(Paper)(() => ({
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    bgcolor: 'background.paper',
}));

interface Props {
    open: boolean;
    onClose: () => void;
    width: '480px';
    disableOutSideClick: false;
    container: any;
    children: React.ReactNode;
}

const LoginModal: React.FC<Props> = ({ open, onClose, width = '480px', disableOutSideClick = false, container, children, ...rest }) => {
    return (
        <>
            <Modal
                open={open}
                onClose={!disableOutSideClick ? onClose : () => false}
                aria-labelledby='modal-modal-title'
                aria-describedby='modal-modal-description'
                container={container}
                BackdropComponent={Backdrop}
                BackdropProps={{
                    timeout: 500,
                }}
                {...rest}
            >
                <PaperStyle elevation={0} sx={{ width: width }}>
                    <Stack direction={'row'} justifyContent={'flex-end'} px={1} pt={1}>
                        <IconButton color={'error'} onClick={onClose}>
                            <Close fontSize={'small'} />
                        </IconButton>
                    </Stack>

                    <Box sx={{ px: 2, pb: 2, textAlign: 'center' }}>{children}</Box>
                </PaperStyle>
            </Modal>
        </>
    );
};

export default LoginModal;
