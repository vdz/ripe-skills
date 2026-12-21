import { clockTicked } from '@/store/clock/clock.actions';
import { selectNow } from '@/store/clock/clock.selectors';
import { deviceRemoved, renameDevice } from '@/store/devices/devices.actions';
import { selectDevice } from '@/store/devices/devices.selectors';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import type { Listener } from '@/store/types';
import { NOTICES } from './types';
import {
	noticeHidden,
	noticeShown,
	renameDialogClosed,
	renameDialogConfirmed,
	renameDialogOpened,
	renameDialogRequested,
	uiInit,
} from './ui.actions';
import { selectNotice, selectNoticeMs, selectRenameDialog } from './ui.selectors';

export const listener: Listener[] = [
	// ── LOCAL PERSISTENCE: the state of the branch that an earlier visit saved comes back through one action. ──
	{
		actionCreator: stateRestore,
		effect: (action, api) => {
			if (!stateRestore.match(action)) return;
			const saved = action.payload.state.ui;
			// expected: nothing saved for this branch, so the state of the reducer stays
			if (!saved) return;
			api.dispatch(uiInit({ ...saved }));
		},
	},

	// ── A DIALOG: the entry in `ui` holds what the dialog shows. The rename stays in the devices branch. ──
	{
		actionCreator: renameDialogRequested,
		effect: (action, api) => {
			if (!renameDialogRequested.match(action)) return;
			const { deviceId } = action.payload;
			const device = selectDevice(api.getState(), deviceId);
			// expected: the device left the list before the tap arrived
			if (device === null) return;
			api.dispatch(renameDialogOpened({ deviceId, draft: device.name }));
		},
	},
	{
		actionCreator: renameDialogConfirmed,
		effect: (_action, api) => {
			const { deviceId, draft } = selectRenameDialog(api.getState());
			const name = draft.trim();
			// expected: Save with no dialog open, or with no name
			if (deviceId === null || name === '') return;
			api.dispatch(renameDevice({ id: deviceId, name }));
			api.dispatch(renameDialogClosed());
		},
	},

	// ── CLEAN-UP: a device left the list. This branch puts away the state that it holds about that device. ──
	{
		actionCreator: deviceRemoved,
		effect: (action, api) => {
			if (!deviceRemoved.match(action)) return;
			const state = api.getState();
			if (selectRenameDialog(state).deviceId !== action.payload.id) return;
			api.dispatch(renameDialogClosed());
			api.dispatch(noticeShown({ kind: NOTICES.deviceRemoved, hideAt: selectNow(state) + selectNoticeMs(state) }));
		},
	},

	// ── A DEADLINE: the state holds the time at which the notice hides. This entry compares it with each tick of the clock. ──
	{
		actionCreator: clockTicked,
		effect: (action, api) => {
			if (!clockTicked.match(action)) return;
			const notice = selectNotice(api.getState());
			if (notice !== null && action.payload.now >= notice.hideAt) api.dispatch(noticeHidden());
		},
	},
];
