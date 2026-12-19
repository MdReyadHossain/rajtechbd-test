import React, { useState } from 'react';
import { ArrowDropDownFilledIcon, Box, Button, Popover } from 'convertupleads-theme';

interface Props {
    buttonText: string;
    children: React.ReactNode;
}

const CustomPopOver: React.FC<Props> = ({ buttonText, children }) => {
    const [anchorEl, setAnchorEl] = useState(null);

    const handleClick = (event: any) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const open = Boolean(anchorEl);
    const id = open ? 'simple-popover' : undefined;

    return (
        <>
            <Button size={'medium'} variant={'tonal'} aria-describedby={id} onClick={handleClick} endIcon={<ArrowDropDownFilledIcon />}>
                {buttonText}
            </Button>
            <Popover
                id={id}
                open={open}
                anchorEl={anchorEl}
                onClose={handleClose}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'left',
                }}
                sx={{
                    '& .MuiPopover-paper': {
                        maxHeight: '245px',
                        height: '100%',
                        boxShadow:
                            '0px 5px 5px -3px rgba(0,0,0,0.2), 0px 8px 10px 1px rgba(0,0,0,0.14), 0px 3px 14px 2px rgba(0,0,0,0.12) !important',
                        '.MuiAccordionSummary-root': {
                            padding: '0px 5px',
                        },
                    },
                }}
            >
                <Box className={'ib_scroll_bar'}>{children}</Box>
            </Popover>
        </>
    );
};
export default CustomPopOver;
