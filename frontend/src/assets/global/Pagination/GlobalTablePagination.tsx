import React from 'react';
import { TablePagination } from 'convertupleads-theme';

interface Props {
    count: number;
    page: number;
    rowsPerPage: number;
    rowsPerPageOptions?: number[];
    onChangePage: (page: number) => void;
    onChangePerPage: (perPage: number, page: number) => void;
}

const GlobalTablePagination: React.FC<Props> = ({
    count = 10,
    page = 1,
    rowsPerPage = 10,
    rowsPerPageOptions = [10, 20, 30, 50, 100],
    onChangePage,
    onChangePerPage,
    ...rest
}) => {
    const handleChangePage = (_event: React.MouseEvent<HTMLButtonElement> | null, newPage: number) => {
        if (onChangePage) onChangePage(newPage + 1);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const perPage = parseInt(event.target.value, 10);
        if (onChangePerPage) onChangePerPage(perPage, 1);
    };

    return (
        <TablePagination
            component={'div'}
            count={count}
            page={page - 1}
            onPageChange={handleChangePage}
            rowsPerPageOptions={rowsPerPageOptions}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            {...rest}
        />
    );
};

export default GlobalTablePagination;
