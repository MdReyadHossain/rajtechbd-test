import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    sidebarSettingsOpen: false,
};

const localStateSlice = createSlice({
    name: 'localState',
    initialState: initialState,
    reducers: {
        toggleSidebarSettingsOpen: (state) => {
            state.sidebarSettingsOpen = !state.sidebarSettingsOpen;
        },
    },
});

export const { toggleSidebarSettingsOpen } = localStateSlice.actions;

export default localStateSlice.reducer;
