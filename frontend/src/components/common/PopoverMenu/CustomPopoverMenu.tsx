import { Box, ListItemIcon, ListItemText, Menu, MenuItem, styled, Typography } from '@mui/material';
import React, { useState } from 'react';
import Styles from './CustomPopoverMenu.module.scss';

const CustomListItemText = styled(ListItemText)(() => ({
    paddingLeft: '0 !important',
}));
const StyledBox = styled(Box)(() => ({
    '&.folderNameChip': {
        width: '24px',
        height: '24px',
    },
}));

const positionLeft: any = {
    anchor: {
        vertical: 'bottom',
        horizontal: 'left',
    },
    transform: {
        vertical: 'top',
        horizontal: 'right',
    },
};

const positionRight = {
    anchor: {
        vertical: 'bottom',
        horizontal: 'right',
    },
    transform: {
        vertical: 'top',
        horizontal: 'left',
    },
};

interface Props {
    wrapperClass?: string;
    menuClass: string;
    position: string;
    onClickHide?: boolean;
    callbackOnClose: () => void;
    children: React.ReactNode;
}

export const CustomPopoverMenu: React.FC<Props> = ({ wrapperClass, menuClass = '', position, onClickHide, callbackOnClose, children }) => {
    const [anchorActionMenu, setAnchorActionMenu] = useState(null);

    const handleOpenMenu = (e: any) => setAnchorActionMenu(e.currentTarget);
    const handleCloseMenu = () => {
        setAnchorActionMenu(null);
        if (callbackOnClose) callbackOnClose();
    };
    let buttonChildren: any = [];

    const renderActionMenu = () => {
        const items: any = [];

        if (Array.isArray(children)) {
            children.forEach((elem, index) => {
                const clickHandler = (e: any, element: any) => {
                    const { onClickHide: onClickHideFromMenuItem, onClick } = element.props;
                    if (onClickHideFromMenuItem || onClickHide) {
                        handleCloseMenu();
                    }
                    onClick(e);
                };

                if (elem.type !== undefined && elem.type.name === CustomPopoverMenuButton.name) {
                    buttonChildren.push(elem);
                } else if (elem.type !== undefined && elem.type.name === CustomPopoverMenuItem.name) {
                    items.push(
                        <MenuItem
                            sx={{ minWidth: '232px' }}
                            disabled={elem.props.disabled}
                            onClick={(e) => clickHandler(e, elem)}
                            key={'action-sidebarMenus-' + index}
                            className={elem.props.className}
                        >
                            <ListItemIcon sx={{ minWidth: '36px' }}>{elem.props.icon}</ListItemIcon>
                            <CustomListItemText inset>{elem.props.title}</CustomListItemText>
                        </MenuItem>
                    );
                } else if (Array.isArray(elem)) {
                    elem.forEach((item, index) => {
                        items.push(
                            <MenuItem
                                onClick={(e) => clickHandler(e, item)}
                                key={'action-sidebarMenus-' + index}
                                className={item.props.className}
                            >
                                <ListItemIcon>{item.props.icon}</ListItemIcon>
                                <ListItemText inset>
                                    <Typography variant='body2' color='text.primary'>
                                        {item.props.title}
                                    </Typography>
                                </ListItemText>
                            </MenuItem>
                        );
                    });
                } else {
                    items.push(elem);
                }
            });

            return items;
        } else {
            buttonChildren = children;
        }
        return null;
    };

    return (
        <Box sx={{ cursor: 'pointer' }}>
            <StyledBox sx={{ cursor: 'pointer' }} className={wrapperClass ? wrapperClass : ''} onClick={handleOpenMenu}>
                {buttonChildren}
            </StyledBox>

            <Menu
                // sx={{minWidth: '462px', maxWidth: '462px'}}
                className={`${menuClass || ''} ${Styles.fbpMoreDropdownWrapper}`}
                id='action-menu'
                anchorEl={anchorActionMenu}
                keepMounted
                open={Boolean(anchorActionMenu)}
                onClose={handleCloseMenu}
                anchorOrigin={position === 'left' ? positionLeft.anchor : positionRight.anchor}
                transformOrigin={position === 'left' ? positionLeft.transform : positionRight.transform}
                MenuListProps={{ className: `${Styles.fbpMoreDropdown} ${menuClass}` }}
            >
                {renderActionMenu()}
            </Menu>
        </Box>
    );
};

export const CustomPopoverMenuButton = ({ children }: { children: React.ReactNode }) => {
    return children;
};

export const CustomPopoverMenuItem = ({ children }: { children: React.ReactNode }) => {
    return children;
};
