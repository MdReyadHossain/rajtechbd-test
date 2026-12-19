import {
    Alert,
    Box,
    Button,
    FormControl,
    FormLabel,
    Grid,
    IconButton,
    Stack,
    TextField,
    Typography,
    VisibilityOffIcon,
    VisibilityOnIcon,
} from 'convertupleads-theme';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { pageRoutes } from '../../../helpers/constant/pageRoutes.ts';
import { selectUserAuthState } from '../../../state/features/userAuth/userAuth.selector.ts';
import { loginUser, resetLoginUser } from '../../../state/features/userAuth/userAuth.slice.ts';

const Login = () => {
    const dispatch: any = useDispatch();
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);

    const toggleShowPassword = () => {
        setShowPassword((prevState) => !prevState);
    };

    const { isLoading, isLogin, isError, error } = useSelector(selectUserAuthState);
    const { handleSubmit, control } = useForm();

    useEffect(() => {
        if (isLogin) {
            navigate(pageRoutes.userDashboard.path);
            dispatch(resetLoginUser());
        }

        return () => {
            dispatch(resetLoginUser());
        };
    }, [isLogin]);

    // ## Form Submit Action
    const onSubmit = (data: any) => {
        dispatch(loginUser(data));
    };

    return (
        <Stack
            direction={'column'}
            component={'form'}
            noValidate
            autoComplete='off'
            onSubmit={handleSubmit(onSubmit)}
            sx={{
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Box sx={{ width: { lg: 450, sm: '100%', xs: '100%' }, margin: '0 auto' }}>
                <Typography variant='h5' mt={1}>
                    Welcome back
                </Typography>
                <Typography variant={'body2'}>Please sign in to your account</Typography>
                <br />
                {isError && (
                    <Alert variant={'standard'} color='error' sx={{ my: 2 }}>
                        {error}
                    </Alert>
                )}
                <Grid container spacing={1} sx={{ flexDirection: 'column' }}>
                    <Grid item sm={12} md={12}>
                        <Controller
                            control={control}
                            name='email'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl required fullWidth error={!!(invalid && error?.message)}>
                                    <FormLabel>Email</FormLabel>
                                    <TextField
                                        type='email'
                                        onChange={onChange}
                                        value={value}
                                        error={!!(invalid && error?.message)}
                                        helperText={invalid && error?.message}
                                    />
                                </FormControl>
                            )}
                            rules={{ required: 'required' }}
                        />
                    </Grid>
                    <Grid item sm={12} md={12}>
                        <Controller
                            control={control}
                            name='password'
                            defaultValue=''
                            render={({ field: { value, onChange }, fieldState: { invalid, error } }) => (
                                <FormControl required fullWidth error={!!(invalid && error?.message)}>
                                    <FormLabel>Password</FormLabel>
                                    <TextField
                                        type={showPassword ? 'text' : 'password'}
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
                            rules={{ required: 'required' }}
                        />
                    </Grid>
                    <Grid item sm={12} md={12}>
                        <Button
                            sx={{ mt: 1 }}
                            fullWidth
                            type={'submit'}
                            disabled={isLoading}
                            variant={'contained'}
                            color={'primary'}
                            size={'large'}
                        >
                            {isLoading ? 'Sign In...' : 'Sign In'}
                        </Button>
                    </Grid>
                </Grid>
                <Stack direction={'row'} mt={3} spacing={1} sx={{ justifyContent: 'center' }}>
                    <Typography variant={'body1'}>Don't have an account? </Typography>
                    <Link to={pageRoutes.userSignup.path} className={'text-decoration-none'}>
                        <Typography variant={'body1'} color={'primary'}>
                            Sign up
                        </Typography>
                    </Link>
                </Stack>
            </Box>
        </Stack>
    );
};

export default Login;
