import { alpha, Box, Chip, List, ListItem, ListItemButton, ListItemText, Stack, useTheme } from 'convertupleads-theme';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { pageRoutes } from '../../helpers/constant/pageRoutes';
import { userLogOut } from '../../state/features/userAuth/userAuth.slice';

interface Props {
    setAnchorEl: React.Dispatch<React.SetStateAction<HTMLButtonElement | null>>;
}

const PopOverMenus: React.FC<Props> = ({ setAnchorEl }) => {
    const { t } = useTranslation();
    const theme = useTheme();
    const dispatch: any = useDispatch();
    const navigate = useNavigate();

    const settingWrapper = {
        border: '1px solid',
        borderColor: alpha(theme.palette.text.primary, 0.1),
        borderRadius: 4,
        backgroundColor: theme.palette.common.white,
        width: 470,
    };

    const handleLogOut = () => {
        dispatch(userLogOut());
        navigate(pageRoutes.userLogin.path);
    };

    const borderStyle = {
        bottom: {
            borderBottom: `1px solid ${alpha(theme.palette.text.primary, 0.1)}`,
        },
        left: {
            borderLeft: `1px solid ${alpha(theme.palette.text.primary, 0.1)}`,
        },
    };

    const handleToggleSettings = (link?: string) => {
        setAnchorEl(null);
        navigate(link ? link : '');
    };

    return (
        <Box sx={settingWrapper}>
            <Stack sx={borderStyle.bottom} py={2} px={2.4} direction={'row'} alignItems={'center'} justifyContent={'space-between'}>
                <Stack direction={'row'} spacing={1}>
                    <Chip variant='tonal' size={'medium'} color='success' label={t('Package')} />
                </Stack>
            </Stack>

            <Stack direction={'row'}>
                <Stack flex={1}>
                    <Stack direction={'row'}>
                        <Stack flex={1} py={0.5}>
                            <List dense sx={{ color: 'text.secondary', p: 0 }}>
                                <ListItem disablePadding onClick={() => handleToggleSettings()}>
                                    <ListItemButton>
                                        <ListItemText primary={t('My Profile')} />
                                    </ListItemButton>
                                </ListItem>
                                <ListItem disablePadding onClick={() => handleToggleSettings()}>
                                    <ListItemButton>
                                        <ListItemText primary={t('Change Password')} />
                                    </ListItemButton>
                                </ListItem>
                                <ListItem disablePadding onClick={() => window.open('https://exmp.canny.io', '_blank')}>
                                    <ListItemButton>
                                        <ListItemText primary={t('Feature Request')} />
                                    </ListItemButton>
                                </ListItem>
                                {/*Switch to admin view*/}
                                {/*Switch to user view*/}
                                <ListItem disablePadding>
                                    <ListItemButton>
                                        <ListItemText primary={t('Switch to user view')} />
                                    </ListItemButton>
                                </ListItem>
                            </List>
                        </Stack>
                        <Stack
                            flex={1}
                            py={0.5}
                            sx={{
                                borderLeft: `1px solid ${alpha(theme.palette.text.primary, 0.1)}`,
                            }}
                        >
                            <List dense sx={{ color: 'text.secondary', p: 0 }}>
                                <ListItem disablePadding onClick={() => { }}>
                                    <ListItemButton>
                                        <ListItemText primary={t('Help/Support')} />
                                    </ListItemButton>
                                </ListItem>
                                <ListItem disablePadding>
                                    <ListItemButton onClick={handleLogOut}>
                                        <ListItemText primary={t('Sign Out')} />
                                    </ListItemButton>
                                </ListItem>
                            </List>
                        </Stack>
                    </Stack>
                </Stack>
            </Stack>
        </Box>
    );
};

export default PopOverMenus;
