import { Skeleton, Stack } from '@mui/material';
import React from 'react';

interface Props {
    count: number;
}

const ConversationListSkeleton: React.FC<Props> = ({ count = 6 }) => {
    return (
        <Stack spacing={1}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='rectangular' height={60} />
            ))}
        </Stack>
    );
};

export default ConversationListSkeleton;
