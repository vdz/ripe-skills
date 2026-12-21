import type { RootState } from '@/store';

export const selectTheme = (state: RootState) => state.ui.theme;
/** The class of the App root. A string is equal by value, so this selector is plain. */
export const selectThemeClassName = (state: RootState) => `theme-${state.ui.theme}`;
export const selectRenameDialog = (state: RootState) => state.ui.dialogs.renameDevice;
export const selectNotice = (state: RootState) => state.ui.notice;
export const selectNoticeMs = (state: RootState) => state.ui.noticeMs;
