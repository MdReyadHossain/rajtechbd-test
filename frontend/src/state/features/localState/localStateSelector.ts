import { RootState } from '../../store';

export const selectLocalState = (state: RootState) => state.localState;
export const selectSidebarSettingsOpen = (state: RootState) => state.localState.sidebarSettingsOpen;
