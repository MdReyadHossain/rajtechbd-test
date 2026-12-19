import React from 'react';
import { List, Skeleton, Stack } from 'convertupleads-theme';

interface Props {
    count: number;
}

const LinksSkeleton: React.FC<Props> = ({ count = 4 }) => {
    return (
        <List dense>
            {Array.from({ length: count }).map((_rowNum, i) => (
                <Stack direction={'row'} alignItems={'center'} justifyContent={'space-between'} py={1} px={2} key={i}>
                    <Skeleton width={250} />
                    <Stack direction={'row'} spacing={1}>
                        <Skeleton variant='circular' height={30} width={30} />
                        <Skeleton variant='circular' height={30} width={30} />
                    </Stack>
                </Stack>
            ))}
        </List>
    );
};

export default LinksSkeleton;
