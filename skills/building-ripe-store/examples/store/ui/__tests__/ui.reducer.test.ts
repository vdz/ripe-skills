import { describe, expect, it } from 'vitest';
import { NOTICES, THEMES } from '../types';
import type { UiState } from '../types';
import { noticeHidden, noticeShown, renameDialogClosed, renameDialogOpened, renameDraftChanged, themeChanged, uiInit } from '../ui.actions';
import { initialState, uiReducer } from '../ui.reducer';

const open: UiState = { ...initialState, dialogs: { renameDevice: { show: true, deviceId: 'd1', draft: 'Phone' } } };

describe('uiReducer', () => {
	it('starts with the light theme and a closed dialog', () => {
		expect(uiReducer(undefined, { type: 'unknown' })).toEqual(initialState);
		expect(initialState.theme).toBe(THEMES.light);
		expect(initialState.dialogs.renameDevice).toEqual({ show: false, deviceId: null, draft: '' });
	});

	it('themeChanged stores the theme that the user chose', () => {
		expect(uiReducer(initialState, themeChanged({ theme: THEMES.dark })).theme).toBe(THEMES.dark);
	});

	it('uiInit puts the state of the payload in the place of the state', () => {
		const saved: UiState = { ...open, theme: THEMES.dark };
		expect(uiReducer(initialState, uiInit(saved))).toEqual(saved);
	});

	it('renameDialogOpened shows the dialog for the device, with the draft of the payload', () => {
		const state = uiReducer(initialState, renameDialogOpened({ deviceId: 'd1', draft: 'Phone' }));
		expect(state.dialogs.renameDevice).toEqual({ show: true, deviceId: 'd1', draft: 'Phone' });
	});

	it('renameDraftChanged stores the text that the user typed', () => {
		const state = uiReducer(open, renameDraftChanged({ text: 'Work phone' }));
		expect(state.dialogs.renameDevice).toEqual({ show: true, deviceId: 'd1', draft: 'Work phone' });
	});

	it('renameDialogClosed puts the dialog back to its first state', () => {
		expect(uiReducer(open, renameDialogClosed()).dialogs.renameDevice).toEqual(initialState.dialogs.renameDevice);
	});

	it('noticeShown stores the notice of the payload, and noticeHidden takes it off', () => {
		const notice = { kind: NOTICES.deviceRemoved, hideAt: 14_000 };
		const shown = uiReducer(initialState, noticeShown(notice));
		expect(shown.notice).toEqual(notice);
		expect(uiReducer(shown, noticeHidden()).notice).toBeNull();
	});
});
