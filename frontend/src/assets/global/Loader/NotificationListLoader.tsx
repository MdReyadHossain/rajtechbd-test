import { Skeleton, Stack } from '@mui/material';
import React from 'react';

interface Props {
    count: number;
}
const NotificationListLoader: React.FC<Props> = ({ count = 6 }) => {
    return (
        <Stack spacing={1}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='rounded' height={56} />
            ))}
        </Stack>
    );
};

export default NotificationListLoader;
