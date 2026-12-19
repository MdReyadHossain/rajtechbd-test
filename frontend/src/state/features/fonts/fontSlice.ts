import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { GoogleFontsResponseI } from '../../../interface/font.interface';

const initialState = {
    data: [] as GoogleFontsResponseI['items'],
    selectedFonts: [],
    isLoading: false,
    isLoaded: false,
    isError: false,
};

const fontSlice = createSlice({
    name: 'font',
    initialState: initialState,
    reducers: {
        fetchFonts(state) {
            state.isLoading = true;
        },
        fetchFontsSuccess(state, action: PayloadAction<GoogleFontsResponseI>) {
            state.data = action.payload.items;

            state.isLoading = false;
            state.isLoaded = true;
            state.isError = false;
        },
    },
});

export default fontSlice.reducer;
export const { fetchFonts, fetchFontsSuccess } = fontSlice.actions;
