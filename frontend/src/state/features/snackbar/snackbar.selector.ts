import { RootState } from '../../store';

export const selectSnackbarItems = (state: RootState) => state.snackbar.items;
