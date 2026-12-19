import { Divider, Skeleton, Stack } from 'convertupleads-theme';
import React from 'react';

interface Props {
    count: number;
}

const JobListSkeleton: React.FC<Props> = ({ count }) => {
    return (
        <Stack gap={1}>
            {Array.from({ length: count }).map((_, index) => (
                <Stack
                    direction={'row'}
                    alignItems={'center'}
                    justifyContent={'space-between'}
                    key={index}
                    sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px', mb: 1, px: 1 }}
                >
                    <Stack direction={'row'} alignItems={'center'} justifyContent={'space-between'} width={'80%'}>
                        <Stack gap={0.5} p={1}>
                            <Skeleton width={350} sx={{ mb: 1.5 }} />
                            <Stack direction={'row'} gap={1}>
                                <Skeleton variant={'rounded'} width={50} sx={{ borderRadius: '20px' }} />
                                <Skeleton variant={'rounded'} width={50} sx={{ borderRadius: '20px' }} />
                                <Skeleton variant={'rounded'} width={50} sx={{ borderRadius: '20px' }} />
                            </Stack>
                        </Stack>
                        <Stack direction={'row'} gap={3} pr={1}>
                            <Skeleton variant={'circular'} width={20} />
                            <Skeleton variant={'circular'} width={20} />
                        </Stack>
                    </Stack>
                    <Divider flexItem orientation={'vertical'} sx={{ py: 6.5, px: 2, mx: 2 }} />
                    <Stack width={'20%'} p={1} gap={1}>
                        <Stack direction={'row'} justifyContent={'space-between'}>
                            <Stack direction={'row'} gap={1}>
                                <Skeleton variant={'circular'} width={20} />
                                <Skeleton width={100} />
                            </Stack>
                            <Skeleton width={30} />
                        </Stack>
                        <Stack direction={'row'} justifyContent={'space-between'}>
                            <Stack direction={'row'} gap={1}>
                                <Skeleton variant={'circular'} width={20} />
                                <Skeleton width={100} />
                            </Stack>
                            <Skeleton width={30} />
                        </Stack>
                    </Stack>
                </Stack>
            ))}
        </Stack>
    );
};

export default JobListSkeleton;
