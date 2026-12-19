import { Skeleton, Table, TableBody, TableCell, TableContainer, TableRow } from '@mui/material';

const TableSkeletonColumn = ({ lastChild = false, ...rest }: { lastChild: boolean; rest?: object }) => {
    return (
        <TableCell {...rest}>
            <Skeleton variant='text' style={{ width: '100px', height: '20px', marginLeft: lastChild ? 'auto' : 'inherit' }} />
        </TableCell>
    );
};

const TableLoaderSkeleton = ({ columns = 6, numberOfRows = 10 }: { columns?: number; numberOfRows?: number }) => {
    return (
        <TableContainer>
            <Table>
                <TableBody>
                    {Array.from({ length: numberOfRows }).map((_rowNum, i) => (
                        <TableRow key={i}>
                            {Array.from({ length: columns }).map((_column, index) => (
                                <TableSkeletonColumn key={index} lastChild={index > 0 && index === columns - 1} />
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
};
export default TableLoaderSkeleton;
