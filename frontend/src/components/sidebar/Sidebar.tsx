import {
    Box,
    ChevronDownIcon,
    ChevronUpIcon,
    CollapseSidebarIcon,
    ExpandSidebarIcon,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    LogoutIcon,
    Stack,
    Typography,
    useTheme
} from 'convertupleads-theme';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Logo from '../auth/Logo.tsx';
import SidebarFooter from './SidebarFooter.tsx';
import { sidebarCollapseButton, SidebarWrapper } from './SidebarStyles.tsx';
import Styles from './sidebar.module.scss';

const Sidebar: React.FC = () => {
    const { t } = useTranslation();
    const theme = useTheme();

    const [open, setOpen] = useState(false);

    const [dropDownOpen, setDropDownOpen] = useState(true);

    const handleSidebarCollapse = () => {
        setOpen((prevState) => !prevState);
    };

    useEffect(() => {
        const updateStateOnScreenSize = () => {
            const screenWidth = window.innerWidth;
            setOpen(screenWidth < 1366);
        };
        updateStateOnScreenSize();

        // Add event listener to update state on window resize
        window.addEventListener('resize', updateStateOnScreenSize);

        // Cleanup: Remove event listener when the component unmounts
        return () => {
            window.removeEventListener('resize', updateStateOnScreenSize);
        };
    }, []);
    const toggleOpenSubMenu = () => {
        setDropDownOpen((dropDownOpen) => !dropDownOpen);
    };

    return (
        <SidebarWrapper direction={'row'} className={open ? 'sidebarCollapsed' : ''} open={open}>
            <Stack bgcolor={'common.white'} justifyContent={'space-between'} width={'100%'}>
                <Box>
                    {/* ## Logo & Collapse Button ## */}
                    <Stack direction={!open ? 'row' : 'column'} justifyContent={'space-between'} alignItems={'center'} p={2} spacing={2}>
                        <Logo width={open ? '50' : '105'} hasCompanyLogo={'Logo'} />
                        {window.innerWidth > 1366 && (
                            <Stack
                                alignItems={'center'}
                                justifyContent={'center'}
                                sx={sidebarCollapseButton}
                                onClick={handleSidebarCollapse}
                            >
                                {!open ? (
                                    <CollapseSidebarIcon sx={{ fill: theme.palette.text.secondary }} fontSize={'small'} />
                                ) : (
                                    <ExpandSidebarIcon sx={{ fill: theme.palette.text.secondary }} fontSize={'small'} />
                                )}
                            </Stack>
                        )}
                    </Stack>
                    <List dense sx={{ p: open ? 2 : '' }} component='nav' className={Styles.sidebarMenuList}>
                        <ListItem disablePadding sx={{ mt: 1.5 }}>
                            <ListItemButton onClick={() => toggleOpenSubMenu()}>
                                <Stack direction={'row'} alignItems={'center'} justifyContent={'space-between'} width={1}>
                                    {!open && (
                                        <Typography variant={'subtitle2'} color={'#A5A7AB'}>
                                            {t('Recruiting')}
                                        </Typography>
                                    )}
                                    {dropDownOpen ? (
                                        <ChevronUpIcon fontSize={'small'} color={'action'} />
                                    ) : (
                                        <ChevronDownIcon fontSize={'small'} color={'action'} />
                                    )}
                                </Stack>
                            </ListItemButton>
                        </ListItem>

                        {!open && (
                            <Typography variant={'subtitle2'} mt={2.5} mb={0.5} ml={2} color={'#A5A7AB'}>
                                {t('Manage')}
                            </Typography>
                        )}
                        {!open && (
                            <Typography variant={'subtitle2'} mt={3} mb={1} ml={2} color={'#A5A7AB'}>
                                {t('Others')}
                            </Typography>
                        )}
                        <ListItem disablePadding>
                            <ListItemButton onClick={() => { }}>
                                <ListItemIcon>
                                    <LogoutIcon />
                                </ListItemIcon>
                                <ListItemText primary={t('Sign Out')} />
                            </ListItemButton>
                        </ListItem>
                    </List>
                </Box>
                {/* Sidebar Footer */}
                <SidebarFooter collapsed={open} />
            </Stack>
        </SidebarWrapper>
    );
};

export default Sidebar;
