import { createReducer } from '@reduxjs/toolkit';
import { THEMES } from './types';
import type { UiState } from './types';
import { noticeHidden, noticeShown, renameDialogClosed, renameDialogOpened, renameDraftChanged, themeChanged, uiInit } from './ui.actions';

export const initialState: UiState = {
	theme: THEMES.light,
	dialogs: {
		renameDevice: { show: false, deviceId: null, draft: '' },
	},
	notice: null,
	noticeMs: 4000,
};

export const uiReducer = createReducer(initialState, (builder) => {
	builder
		.addCase(themeChanged, (state, action) => {
			state.theme = action.payload.theme;
		})
		.addCase(uiInit, (_state, action) => action.payload)
		.addCase(renameDialogOpened, (state, action) => {
			const { deviceId, draft } = action.payload;
			state.dialogs.renameDevice = { show: true, deviceId, draft };
		})
		.addCase(renameDraftChanged, (state, action) => {
			state.dialogs.renameDevice.draft = action.payload.text;
		})
		.addCase(renameDialogClosed, (state) => {
			state.dialogs.renameDevice = initialState.dialogs.renameDevice;
		})
		.addCase(noticeShown, (state, action) => {
			state.notice = action.payload;
		})
		.addCase(noticeHidden, (state) => {
			state.notice = null;
		});
});
