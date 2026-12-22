import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, AlertTitle, Box, Chip, Stack } from 'convertupleads-theme';
import { selectSnackbarItems } from '../state/features/snackbar/snackbar.selector';
import { dismissSnackbar } from '../state/features/snackbar/snackbar.slice';
import styles from './ToastContainer.module.scss';

export const ToastContainer: React.FC = () => {
    const dispatch = useDispatch();
    const toasts = useSelector(selectSnackbarItems);

    useEffect(() => {
        if (toasts.length === 0) return;

        const timers = toasts.map((toast) =>
            window.setTimeout(() => {
                dispatch(dismissSnackbar(toast.id));
            }, 6000),
        );

        return () => {
            timers.forEach((id) => window.clearTimeout(id));
        };
    }, [toasts, dispatch]);

    if (toasts.length === 0) return null;

    return (
        <Box className={styles.toastStack} aria-live="polite">
            <Stack spacing={1}>
                {toasts.map((toast) => (
                    <Alert
                        key={toast.id}
                        severity={toast.variant}
                        variant="standard"
                        onClose={() => dispatch(dismissSnackbar(toast.id))}
                        sx={{
                            bgcolor: '#ffffff',
                            border: '1px solid',
                            borderColor: 'divider',
                            boxShadow: 2,
                        }}
                    >
                        <AlertTitle
                            sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}
                        >
                            <span>{toast.title}</span>
                            {toast.badge && (
                                <Chip
                                    label={toast.badge}
                                    size="xSmall"
                                    variant="tonal"
                                    color={toast.variant}
                                />
                            )}
                        </AlertTitle>
                        {toast.message}
                    </Alert>
                ))}
            </Stack>
        </Box>
    );
};
