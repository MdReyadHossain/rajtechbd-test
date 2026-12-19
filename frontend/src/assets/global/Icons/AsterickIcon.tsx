import { useTheme } from '@mui/material';

export const AsteriskIcon = () => {
    const theme = useTheme();

    return (
        <span
            style={{
                color: theme.palette.error.main,
            }}
        >
            *
        </span>
    );
};
