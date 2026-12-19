import { Skeleton, Stack } from 'convertupleads-theme';
import React from 'react';

interface Props {
    count: number;
}

const ModuleListSkeleton: React.FC<Props> = ({ count = 6 }) => {
    return (
        <Stack spacing={1}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='rounded' height={40} />
            ))}
        </Stack>
    );
};

export default ModuleListSkeleton;
