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

const WarningSnackbar = () => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const { isWarningSnackbarOpen, warningMessage } = useSelector(({ snackbar }: RootState) => snackbar);

    const handleClose = (_event: SyntheticEvent<Element, Event> | Event, reason: SnackbarCloseReason) => {
        if (reason === 'clickaway') {
            return;
        }
        dispatch(clearSnackbar());
    };

    return (
        <Snackbar
            open={isWarningSnackbarOpen}
            sx={{ minWidth: 300, maxWidth: 400 }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            // TransitionComponent={SlideRight}
            autoHideDuration={4000}
            onClose={handleClose}
        >
            <CustomAlert
                onClose={(e) => handleClose(e, 'clickaway')}
                severity='warning'
                sx={{ width: '100%', color: theme.palette.success.contrastText }}
            >
                {warningMessage}
            </CustomAlert>
        </Snackbar>
    );
};

export default WarningSnackbar;
