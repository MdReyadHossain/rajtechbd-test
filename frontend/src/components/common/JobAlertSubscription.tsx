import EmailIcon from '@mui/icons-material/Email';
import { Box, Button, Container, IconButton, InputBase, Paper, Stack, Typography } from '@mui/material';

const JobAlertSubscription = () => {
    return (
        <>
            <Container maxWidth='xl'>
                <Typography className='' variant='h3'>
                    Get Job Alerts
                </Typography>
                <Typography variant='body2'>
                    Sign up for our newsletter to get hand-picked tech jobs in Japan – straight to your inbox.
                </Typography>
                <Box className='email-subscribe' sx={{ display: 'flex', justifyContent: 'space-around', mt: 3 }}>
                    <Stack direction='row' spacing={2}>
                        <Paper component='form' sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: 400 }}>
                            <IconButton sx={{ p: '10px' }} aria-label='sidebarMenus'>
                                <EmailIcon />
                            </IconButton>
                            <InputBase
                                sx={{ ml: 1, flex: 1 }}
                                placeholder='Your email address'
                                inputProps={{ 'aria-label': 'search google maps' }}
                            />
                        </Paper>
                        <Button size={'large'} color={'secondary'} variant={'contained'}>
                            Sign Up ➜
                        </Button>
                    </Stack>
                </Box>
            </Container>
        </>
    );
};

export default JobAlertSubscription;
