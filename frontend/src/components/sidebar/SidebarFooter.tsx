import React from 'react';
import { useSelector } from 'react-redux';
import { alpha, Avatar, Badge, Box, IconButton, MoreHorizontalIcon, Popover, Stack, Typography, useTheme } from 'convertupleads-theme';
import PopOverMenus from './PopOverMenus';
import { getFullName } from '../../helpers/utils/getFullName';
import { selectUserAuthState } from '../../state/features/userAuth/userAuth.selector';

interface Props {
    collapsed: boolean;
}

const SidebarFooter: React.FC<Props> = ({ collapsed }) => {
    const theme = useTheme();
    const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);

    const { data: userData } = useSelector(selectUserAuthState);
    const { firstName, lastName, image } = userData || ({} as any);
    const fullName = getFullName(firstName, lastName);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const open = Boolean(anchorEl);
    return (
        <Box borderTop={'1px solid'} borderColor={alpha(theme.palette.text.primary, 0.06)}>
            <Stack direction={'row'} alignItems={'center'} justifyContent={!collapsed ? 'space-between' : 'center'} p={2}>
                <Stack direction={'row'} alignItems={'center'} spacing={1}>
                    <Box component='span'>
                        <Badge
                            color='success'
                            variant='dot'
                            overlap='circular'
                            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                            onClick={handleClick}
                            sx={{ cursor: 'pointer' }}
                        >
                            <Avatar src={image && image} size='medium' alt={fullName}>
                                {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
                            </Avatar>
                        </Badge>
                    </Box>
                    {!collapsed && (
                        <Typography variant='subtitle2' className={'cursor-pointer'} color={'text.secondary'} onClick={handleClick}>
                            {fullName}
                        </Typography>
                    )}
                </Stack>
                {!collapsed && (
                    <IconButton
                        sx={{
                            cursor: 'pointer',
                        }}
                        onClick={handleClick}
                    >
                        <MoreHorizontalIcon color='primary' fontSize='medium' />
                    </IconButton>
                )}
            </Stack>
            <Popover
                open={open}
                anchorEl={anchorEl}
                onClose={handleClose}
                anchorOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                }}
                transformOrigin={{
                    vertical: 'bottom',
                    horizontal: 'left',
                }}
                slotProps={{
                    paper: {
                        style: {
                            background: 'none', // Remove the paper background
                            boxShadow: 'none', // Remove box shadow
                        },
                    },
                }}
            >
                <PopOverMenus setAnchorEl={setAnchorEl} />
            </Popover>
        </Box>
    );
};

export default SidebarFooter;
