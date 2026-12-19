import { Grid, Skeleton } from 'convertupleads-theme';
import React from 'react';

interface Props {
    count: number;
}

const CardSkeleton: React.FC<Props> = ({ count = 3 }) => {
    return (
        <Grid container spacing={1} mb={2}>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Grid item lg={6} md={6} xl={4} xs={12} key={i}>
                    <Skeleton variant='rectangular' height={285} />
                </Grid>
            ))}
        </Grid>
    );
};

export default CardSkeleton;
