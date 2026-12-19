import { Divider, Grid, Paper, Skeleton, Stack, Table, TableBody, TableCell, TableHead, TableRow } from 'convertupleads-theme';

const ProfileSkeleton = () => {
    return (
        <Grid container spacing={2} mt={0}>
            <Grid item sm={3} md={3}>
                <Paper elevation={0}>
                    <Stack alignItems={'center'} gap={1} p={3}>
                        <Skeleton variant={'circular'} width={100} height={100} sx={{ mt: -4 }} />
                        <Skeleton width={150} height={30} />
                        <Skeleton variant={'rounded'} width={100} height={25} sx={{ borderRadius: '15px' }} />
                    </Stack>
                    <Stack gap={2} p={2}>
                        <Skeleton height={30} width={300} />
                        <Stack direction={'row'} gap={1} alignItems={'center'}>
                            <Skeleton variant={'circular'} width={30} height={30} />
                            <Skeleton width={250} />
                        </Stack>
                        <Stack direction={'row'} gap={1} alignItems={'center'}>
                            <Skeleton variant={'circular'} width={30} height={30} />
                            <Skeleton width={250} />
                        </Stack>
                        <Stack direction={'row'} gap={1} alignItems={'center'}>
                            <Skeleton variant={'circular'} width={30} height={30} />
                            <Skeleton width={250} />
                        </Stack>
                        <Divider sx={{ my: 2 }} />
                        <Stack gap={3}>
                            <Skeleton height={30} width={300} />
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton width={130} />
                                <Skeleton width={130} />
                            </Stack>
                        </Stack>
                        <Divider sx={{ my: 1.5 }} />
                        <Stack gap={1}>
                            <Skeleton height={30} width={300} />
                            <Stack direction={'row'} gap={2} alignItems={'center'}>
                                <Skeleton variant={'circular'} width={30} height={30} />
                                <Skeleton variant={'circular'} width={30} height={30} />
                                <Skeleton variant={'circular'} width={30} height={30} />
                            </Stack>
                        </Stack>
                    </Stack>
                </Paper>
            </Grid>
            <Grid item sm={9} md={9}>
                <Paper elevation={0}>
                    <Stack p={2}>
                        <Stack gap={2} py={2} direction={'row'}>
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                            <Skeleton height={30} width={100} />
                        </Stack>
                        <Divider />
                        <Stack py={2}>
                            <Skeleton variant={'rounded'} height={150} width={''} />
                        </Stack>
                        <Table variant={'bordered'}>
                            <TableHead>
                                <TableRow>
                                    <TableCell>
                                        <Skeleton width={250} />
                                    </TableCell>
                                    <TableCell>
                                        <Skeleton width={100} />
                                    </TableCell>
                                </TableRow>
                            </TableHead>
                            {Array.from({ length: 5 }).map((_, index) => (
                                <TableBody key={index}>
                                    <TableRow>
                                        <TableCell>
                                            <Skeleton width={350} />
                                            <Skeleton width={250} />
                                        </TableCell>
                                        <TableCell>
                                            <Stack direction={'row'} gap={1}>
                                                <Skeleton variant={'circular'} width={30} height={30} />
                                                <Skeleton variant={'circular'} width={30} height={30} />
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            ))}
                        </Table>
                    </Stack>
                </Paper>
            </Grid>
        </Grid>
    );
};

export default ProfileSkeleton;
