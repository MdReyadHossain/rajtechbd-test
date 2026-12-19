import { Skeleton } from '@mui/material';
import React from 'react';

interface Props {
    count: number;
}

const FolderListSkeleton: React.FC<Props> = ({ count = 1 }) => {
    return (
        <div style={{ padding: '12px' }}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='rounded' height={32} style={{ marginBottom: '6px' }} />
            ))}
        </div>
    );
};

export default FolderListSkeleton;
