import { Skeleton } from '@mui/material';
import React from 'react';

interface Props {
    count?: number;
}

const ListSkeleton: React.FC<Props> = ({ count = 6 }) => {
    return (
        <div style={{ padding: '12px' }}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Skeleton key={i} variant='text' style={{ marginBottom: '6px' }} />
            ))}
        </div>
    );
};

export default ListSkeleton;
