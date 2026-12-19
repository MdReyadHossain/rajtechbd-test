import {
    Box,
    Button,
    Checkbox,
    FormControl,
    FormControlLabel,
    FormHelperText,
    FormLabel,
    Grid,
    IconButton,
    Stack,
    TextField,
    Typography,
    VisibilityOffIcon,
    VisibilityOnIcon
} from 'convertupleads-theme';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { pageRoutes } from '../../../helpers/constant/pageRoutes.ts';
import { resetLoginUser } from '../../../state/features/userAuth/userAuth.slice.ts';

const SignUp = () => {
    const dispatch = useDispatch();
    const { handleSubmit, control } = useForm();

    const [email, setEmail] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const toggleShowPassword = () => {
        setShowPassword((prevState) => !prevState);
    };

    // ## Form Submit Action
    const onSubmit = (data: any) => {
        setEmail(data.email);
        // dispatch(signUpUser(data));
    };

    useEffect(() => {
        return () => {
            dispatch(resetLoginUser());
        };
    }, []);

    // ## render content
    let content = null;
    if (showPassword) {
        content = (
            <Stack direction={'column'} alignItems={'center'} spacing={2}>
                <img src={''} alt={''} />
                <Typography variant={'body1'} textAlign={'center'}>
                    A mail has been sent to your email address <Typography color={'primary'}>{email}</Typography> Please check and verify
                </Typography>
            </Stack>
        );
    } else {
        content = (
            <>
                <Typography variant={'h5'}>Sign up</Typography>
                <Typography variant={'body2'} mb={1}>
                    Sign up now and unlock exclusive access!
                </Typography>
                <br />
                {/* {isError && (
                    <Alert severity={'error'} sx={{ my: 2 }}>
                        {error}
                    </Alert>
                )} */}
                <Grid container spacing={1.4} sx={{ flexDirection: { lg: 'row', sm: 'column', xs: 'column' } }}>
                    <Grid item sm={6} md={6} sx={{ width: { lg: '100%', xl: '100%', xs: '100%' } }}>
                        <Controller
                            control={control}
                            name='firstName'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl fullWidth required error={!!(invalid && error?.message)}>
                                    <FormLabel>First Name</FormLabel>
                                    <TextField
                                        type='text'
                                        placeholder='John'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                    />
                                </FormControl>
                            )}
                        />
                    </Grid>
                    <Grid item sm={6} md={6}>
                        <Controller
                            control={control}
                            name='lastName'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl fullWidth required error={!!(invalid && error?.message)}>
                                    <FormLabel>Last Name</FormLabel>
                                    <TextField
                                        type='text'
                                        placeholder='Doe'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                    />
                                </FormControl>
                            )}
                        />
                    </Grid>
                    <Grid item sm={12} md={12}>
                        <Controller
                            control={control}
                            name='email'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl fullWidth required error={!!(invalid && error?.message)}>
                                    <FormLabel>Email</FormLabel>
                                    <TextField
                                        type='email'
                                        placeholder='johndoe@businessemail.com'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                    />
                                </FormControl>
                            )}
                        />
                    </Grid>
                    <Grid item sm={12} md={12}>
                        <Controller
                            control={control}
                            name='password'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl fullWidth required error={!!(invalid && error?.message)}>
                                    <FormLabel>Password</FormLabel>
                                    <TextField
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder='******'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                        InputProps={{
                                            endAdornment: (
                                                <IconButton onClick={toggleShowPassword}>
                                                    {showPassword ? <VisibilityOffIcon /> : <VisibilityOnIcon />}
                                                </IconButton>
                                            ),
                                        }}
                                    />
                                </FormControl>
                            )}
                        />
                    </Grid>

                    <Grid item sm={12} md={12}>
                        <Controller
                            control={control}
                            name='companyName'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl fullWidth required error={!!(invalid && error?.message)}>
                                    <FormLabel>Organization Name</FormLabel>
                                    <TextField
                                        type='text'
                                        placeholder='Organization name'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                    />
                                </FormControl>
                            )}
                        />
                    </Grid>

                    <Grid item md={12}>
                        <FormControlLabel
                            control={
                                <Controller
                                    control={control}
                                    name='checked'
                                    defaultValue={false}
                                    render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                        <FormControl required error={invalid}>
                                            <Stack direction={'row'} spacing={0} alignItems={'flex-start'} mt={1}>
                                                <Checkbox value={value} onChange={onChange} color={'primary'} size='small' />
                                                <Typography variant={'body1'} color={'#6F818F'}>
                                                    {' '}
                                                    I have read and agree with all of these{' '}
                                                    <a href={'https://exmp.com/terms-and-conditions'} target={'_blank'} rel='noreferrer'>
                                                        <Typography component={'span'} variant={'body1'} className={'text-underline'}>
                                                            Terms of conditions{' '}
                                                        </Typography>
                                                    </a>{' '}
                                                    and{' '}
                                                    <a href={'https://exmp.com/privacy-policy'} target={'_blank'} rel='noreferrer'>
                                                        <Typography component={'span'} variant={'body1'} className={'text-underline'}>
                                                            Privacy Policy{' '}
                                                        </Typography>
                                                    </a>
                                                </Typography>
                                            </Stack>
                                            <FormHelperText sx={{ mt: 0, mb: 1 }}>{invalid && error?.message}</FormHelperText>
                                        </FormControl>
                                    )}
                                />
                            }
                            label={undefined}
                        />
                    </Grid>
                    <Grid item sm={12} md={12}>
                        <Button sx={{ mt: 1 }} fullWidth size={'large'} variant={'contained'} type={'submit'}>
                            Sign up
                        </Button>
                    </Grid>
                </Grid>
                <Stack direction={'row'} mt={2} spacing={1} sx={{ justifyContent: 'center' }}>
                    <Typography variant={'body1'}>Already have an account? </Typography>
                    <Link to={pageRoutes.userLogin.path} className={'text-decoration-none'}>
                        <Typography color={'primary'} variant={'body1'}>
                            Sign in
                        </Typography>
                    </Link>
                </Stack>
            </>
        );
    }

    return (
        <Box sx={{ backgroundColor: '#fff' }}>
            <Stack
                direction={'column'}
                component={'form'}
                noValidate
                autoComplete='off'
                onSubmit={handleSubmit(onSubmit)}
                sx={{
                    height: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Box sx={{ width: { lg: 500, sm: '100%', xs: '100%' }, margin: '0 auto' }}>{content}</Box>
            </Stack>
        </Box>
    );
};

export default SignUp;
