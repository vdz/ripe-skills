import { createAction } from '@reduxjs/toolkit';
import type { Notice, RenameDialogOpenedPayload, RenameDialogRequestedPayload, RenameDraftChangedPayload, ThemePayload, UiState } from './types';

// The user chose a theme.
export const themeChanged = createAction<ThemePayload>('ui/themeChanged');
// The state of the branch that an earlier visit saved. The listener dispatches it for `stateRestore`.
export const uiInit = createAction<UiState>('ui/uiInit');

// The tap on Rename. The listener reads the name of the device and opens the dialog. No reducer handles it.
export const renameDialogRequested = createAction<RenameDialogRequestedPayload>('ui/renameDialogRequested');
export const renameDialogOpened = createAction<RenameDialogOpenedPayload>('ui/renameDialogOpened');
export const renameDraftChanged = createAction<RenameDraftChangedPayload>('ui/renameDraftChanged');
// The tap on Save. The listener sends the rename and closes the dialog. No reducer handles it.
export const renameDialogConfirmed = createAction('ui/renameDialogConfirmed');
export const renameDialogClosed = createAction('ui/renameDialogClosed');

export const noticeShown = createAction<Notice>('ui/noticeShown');
export const noticeHidden = createAction('ui/noticeHidden');
