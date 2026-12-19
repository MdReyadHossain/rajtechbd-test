import { Skeleton } from '@mui/material';
import React from 'react';

interface Props {
    count: 6;
}

const WorkflowListSkeleton: React.FC<Props> = ({ count = 6 }) => {
    return Array.from({ length: count }).map((_rowNum, i) => <Skeleton key={i} variant='rectangular' height={60} sx={{ mb: 1 }} />);
};

export default WorkflowListSkeleton;
