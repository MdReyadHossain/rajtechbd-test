import { List, ListItem, Skeleton, Stack } from 'convertupleads-theme';
import React from 'react';

interface Props {
    count: number;
}

const FormListSkeleton: React.FC<Props> = ({ count = 5 }) => {
    return (
        <List>
            {Array.from({ length: count }).map((_, index) => (
                <ListItem
                    key={index}
                    sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px', mb: 2, py: 3 }}
                    secondaryAction={
                        <Stack direction={'row'} gap={1}>
                            <Skeleton variant={'circular'} width={20} />
                            <Skeleton variant={'circular'} width={20} />
                            <Skeleton variant={'circular'} width={20} />
                        </Stack>
                    }
                >
                    <Stack gap={0.5}>
                        <Skeleton width={400} />
                        <Stack direction={'row'} gap={1}>
                            <Skeleton variant={'rounded'} width={80} sx={{ borderRadius: '20px' }} />
                            <Skeleton variant={'rounded'} width={90} sx={{ borderRadius: '20px' }} />
                        </Stack>
                    </Stack>
                </ListItem>
            ))}
        </List>
    );
};

export default FormListSkeleton;
