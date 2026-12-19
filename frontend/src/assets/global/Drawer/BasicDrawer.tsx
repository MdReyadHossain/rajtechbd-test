import React from 'react';
import { Box, Divider, Drawer, Stack, Typography } from 'convertupleads-theme';
import IconButton from '@mui/material/IconButton';
import { Clear } from '@mui/icons-material';

interface Props {
    transitionDuration?: number;
    open: boolean;
    onClose: () => void;
    title?: any;
    borderRadius?: number | string;
    px?: number;
    py?: number;
    width?: string;
    height?: string;
    children: React.ReactNode;
    anchor?: 'right' | 'top' | 'bottom' | 'left';
    top?: string;
    left?: string;
}

const BasicDrawer: React.FC<Props> = ({
    transitionDuration,
    open,
    onClose,
    title = '',
    borderRadius,
    px = 3,
    py = 2,
    width = 850,
    height,
    children,
    anchor = 'right',
    top,
    left = 'auto',
}) => {
    return (
        <Drawer
            transitionDuration={transitionDuration}
            anchor={anchor}
            open={open}
            onClose={onClose}
            sx={{
                '& .MuiPaper-root': {
                    borderRadius: borderRadius,
                    maxWidth: width,
                    width: '100%',
                    height: height,
                },
            }}
            PaperProps={{
                style: {
                    left: left,
                    top: top,
                },
            }}
        >
            <Box sx={{ height: '100%' }}>
                <Stack direction='row' justifyContent='space-between' alignItems='center' spacing={2} px={3} py={2}>
                    <Typography variant={'h6'}>{title}</Typography>
                    <IconButton onClick={onClose} color={'error'}>
                        <Clear />
                    </IconButton>
                </Stack>

                <Divider />
                <Box sx={{ px: px, py: py }}>{children}</Box>
            </Box>
        </Drawer>
    );
};

export default BasicDrawer;
