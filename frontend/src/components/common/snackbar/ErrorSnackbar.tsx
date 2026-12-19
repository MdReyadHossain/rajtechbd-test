import { forwardRef, ReactNode, SyntheticEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, AlertProps, Snackbar, SnackbarCloseReason, useTheme } from 'convertupleads-theme';
import { RootState } from '../../../state/store';
import { clearSnackbar } from '../../../state/features/snackbar/snackbarSlice';

interface CustomAlertProps extends AlertProps {
    children: ReactNode;
}

const CustomAlert = forwardRef<HTMLDivElement, CustomAlertProps>((props, ref) => {
    const { children, ...rest } = props;

    return (
        <Alert elevation={6} ref={ref} variant='filled' {...rest}>
            {children}
        </Alert>
    );
});

CustomAlert.displayName = 'CustomAlert';

const ErrorSnackbar = () => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const { isErrorSnackbarOpen, errorMessage } = useSelector(({ snackbar }: RootState) => snackbar);

    const handleClose = (event: Event | SyntheticEvent<Element>, reason: SnackbarCloseReason) => {
        console.log('====event===', event);
        if (reason === 'clickaway') {
            // return;
        }
        console.log(event);
        dispatch(clearSnackbar());
    };

    return (
        <Snackbar
            open={isErrorSnackbarOpen}
            sx={{ minWidth: 300, maxWidth: 400 }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            // TransitionComponent={SlideRight}
            autoHideDuration={4000}
            onClose={(e) => handleClose(e, 'clickaway')}
        >
            <CustomAlert
                onClose={(e) => handleClose(e, 'clickaway')}
                severity='error'
                sx={{ width: '100%', color: theme.palette.success.contrastText }}
            >
                {errorMessage}
            </CustomAlert>
        </Snackbar>
    );
};

export default ErrorSnackbar;
