import React from 'react';
import { Skeleton, Stack } from '@mui/material';

interface Props {
    count: 6;
}

const JobPostLeftSideListLoader: React.FC<Props> = ({ count }) => {
    return (
        <Stack spacing={1}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='rectangular' height={60} />
            ))}
        </Stack>
    );
};

export default JobPostLeftSideListLoader;
