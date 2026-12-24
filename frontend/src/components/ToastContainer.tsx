import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, AlertTitle, Box, Chip, Stack } from 'convertupleads-theme';
import { selectSnackbarItems } from '../state/features/snackbar/snackbar.selector';
import { dismissSnackbar } from '../state/features/snackbar/snackbar.slice';
import styles from './ToastContainer.module.scss';

export const ToastContainer: React.FC = () => {
    const dispatch = useDispatch();
    const toasts = useSelector(selectSnackbarItems);
    const timersRef = useRef<Map<string, number>>(new Map());

    useEffect(() => {
        const activeIds = new Set(toasts.map((t) => t.id));

        // Clear timers for toasts that were dismissed
        for (const [id, timerId] of timersRef.current.entries()) {
            if (!activeIds.has(id)) {
                window.clearTimeout(timerId);
                timersRef.current.delete(id);
            }
        }

        // Start independent 6s timer only for newly added toasts
        for (const toast of toasts) {
            if (!timersRef.current.has(toast.id)) {
                const timerId = window.setTimeout(() => {
                    timersRef.current.delete(toast.id);
                    dispatch(dismissSnackbar(toast.id));
                }, 6000);
                timersRef.current.set(toast.id, timerId);
            }
        }
    }, [toasts, dispatch]);

    useEffect(() => {
        const timers = timersRef.current;
        return () => {
            for (const timerId of timers.values()) {
                window.clearTimeout(timerId);
            }
            timers.clear();
        };
    }, []);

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
