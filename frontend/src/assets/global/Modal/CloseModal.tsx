import React from 'react';
import { Box, CloseIcon, Modal, Stack, IconButton } from 'convertupleads-theme';

interface Props {
    open: boolean;
    onClose: () => void;
    width?: number | string;
    disableOutSideClick?: boolean;
    children: React.ReactNode;
}

const CloseModal: React.FC<Props> = ({ open, onClose, width = 480, disableOutSideClick = false, children, ...rest }) => {
    return (
        <React.Fragment>
            <Modal
                open={open}
                onClose={!disableOutSideClick ? onClose : () => false}
                aria-labelledby='modal-modal-title'
                aria-describedby='modal-modal-description'
                {...rest}
            >
                <>
                    <Stack direction={'row'} justifyContent={'flex-end'} px={1} pt={1}>
                        <IconButton color={'error'} onClick={onClose}>
                            <CloseIcon fontSize={'small'} />
                        </IconButton>
                    </Stack>
                    <Box sx={{ px: 2, pb: 2, textAlign: 'center' }}>{children}</Box>
                </>
            </Modal>
        </React.Fragment>
    );
};

export default CloseModal;
