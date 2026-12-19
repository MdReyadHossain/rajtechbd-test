import { CircularProgress, Stack } from '@mui/material';

const CircleLoader = () => {
    return (
        <Stack direction={'row'} justifyContent={'center'} alignItems={'center'} sx={{ height: '70vh' }}>
            <CircularProgress color='primary' />
        </Stack>
    );
};

export default CircleLoader;
