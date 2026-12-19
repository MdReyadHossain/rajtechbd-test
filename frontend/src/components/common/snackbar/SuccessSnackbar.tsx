import { forwardRef, ReactNode, SyntheticEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, AlertProps, Snackbar, SnackbarCloseReason, useTheme } from 'convertupleads-theme';
import { clearSnackbar } from '../../../state/features/snackbar/snackbarSlice';
import { RootState } from '../../../state/store';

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

const SuccessSnackbar = () => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const { isSuccessSnackbarOpen, successMessage } = useSelector(({ snackbar }: RootState) => snackbar);

    const handleClose = (_event: SyntheticEvent<Element, Event> | Event, reason: SnackbarCloseReason) => {
        if (reason === 'clickaway') {
            // return;
        }
        dispatch(clearSnackbar());
    };

    return (
        <Snackbar
            open={isSuccessSnackbarOpen}
            sx={{ minWidth: 300, maxWidth: 400 }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            // TransitionComponent={SlideRight}
            autoHideDuration={4000}
            onClose={handleClose}
        >
            <CustomAlert
                onClose={(e) => handleClose(e, 'clickaway')}
                severity='success'
                sx={{ width: '100%', color: theme.palette.success.contrastText }}
            >
                {successMessage}
            </CustomAlert>
        </Snackbar>
    );
};

export default SuccessSnackbar;
