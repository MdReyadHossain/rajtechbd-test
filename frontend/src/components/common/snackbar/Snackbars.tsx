import { useDispatch } from 'react-redux';
import ErrorSnackbar from './ErrorSnackbar.tsx';
import SuccessSnackbar from './SuccessSnackbar.tsx';
import WarningSnackbar from './WarningSnackbar.tsx';
import { AppDispatch } from '../../../state/store';
import { showErrorSnackbar, showSuccessSnackbar, showWarningSnackbar } from '../../../state/features/snackbar/snackbarSlice';

const Snackbars = () => {
    const dispatch = useDispatch<AppDispatch>();

    // success snackbar added to global window object
    (window as any).showSuccessMessage = (message: string) => {
        dispatch(showSuccessSnackbar(message));
    };

    // error snackbar added to global window object
    (window as any).showErrorMessage = (message: string) => {
        dispatch(showErrorSnackbar(message));
    };

    // warning snackbar added to global window object
    (window as any).showWarningMessage = (message: string) => {
        dispatch(showWarningSnackbar(message));
    };

    return (
        <>
            <SuccessSnackbar />
            <ErrorSnackbar />
            {/*<InfoSnackbar />*/}
            <WarningSnackbar />
        </>
    );
};

export default Snackbars;
