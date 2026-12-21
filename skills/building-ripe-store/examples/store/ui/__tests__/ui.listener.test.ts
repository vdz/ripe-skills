import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reportError } from '@/shared/api/monitoring';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { clockTicked } from '@/store/clock/clock.actions';
import { deviceRemoved, renameDevice } from '@/store/devices/devices.actions';
import { initialState as devicesInitialState } from '@/store/devices/devices.reducer';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { NOTICES, THEMES } from '../types';
import type { UiState } from '../types';
import { renameDialogConfirmed, renameDialogRequested, renameDraftChanged, uiInit } from '../ui.actions';
import { listener } from '../ui.listener';
import { initialState } from '../ui.reducer';
import { selectNotice, selectRenameDialog, selectThemeClassName } from '../ui.selectors';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));

/** The listeners of the branch over a list that holds one device. */
function start(): TestHarness {
	const devices = { ...devicesInitialState, items: ['d1'], byId: { d1: { id: 'd1', name: 'Phone', model: 'P9' } } };
	return makeTestHarness(listener, { preloadedState: { devices } });
}

const state = (harness: TestHarness) => harness.store.getState();
const sent = (harness: TestHarness, type: string) => harness.dispatched.filter((action) => action.type === type);

beforeEach(() => vi.resetAllMocks());

describe('local persistence', () => {
	it('the saved state of the branch comes back through one action', () => {
		const saved: UiState = { ...initialState, theme: THEMES.dark, dialogs: { renameDevice: { show: true, deviceId: 'd1', draft: 'Work' } } };
		const harness = start();
		harness.store.dispatch(stateRestore({ state: { ui: saved }, savedAt: 1000 }));
		expect(sent(harness, uiInit.type)).toEqual([uiInit(saved)]);
		expect(state(harness).ui).toEqual(saved);
		expect(selectThemeClassName(state(harness))).toBe('theme-dark');
	});

	it('with nothing saved for the branch, the state of the reducer stays', () => {
		const harness = start();
		harness.store.dispatch(stateRestore({ state: {}, savedAt: null }));
		expect(sent(harness, uiInit.type)).toEqual([]);
		expect(state(harness).ui).toEqual(initialState);
		expect(reportError).not.toHaveBeenCalled();
	});

	it('a restored notice hides at the first tick after its time', () => {
		const saved: UiState = { ...initialState, notice: { kind: NOTICES.deviceRemoved, hideAt: 5000 } };
		const harness = start();
		harness.store.dispatch(stateRestore({ state: { ui: saved }, savedAt: 1000 }));
		expect(selectNotice(state(harness))).toEqual(saved.notice);
		harness.store.dispatch(clockTicked({ now: 9000 }));
		expect(selectNotice(state(harness))).toBeNull();
	});
});

describe('a dialog', () => {
	it('the tap opens the dialog with the name of the device as the draft', () => {
		const harness = start();
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		expect(selectRenameDialog(state(harness))).toEqual({ show: true, deviceId: 'd1', draft: 'Phone' });
	});

	it('a tap for a device that is not in the list opens nothing', () => {
		const harness = start();
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd9' }));
		expect(selectRenameDialog(state(harness)).show).toBe(false);
		expect(reportError).not.toHaveBeenCalled();
	});

	it('Save sends the rename of the devices branch with the name that the user typed, and closes the dialog', () => {
		const harness = start();
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		harness.store.dispatch(renameDraftChanged({ text: ' Work phone ' }));
		harness.store.dispatch(renameDialogConfirmed());
		expect(sent(harness, renameDevice.type)).toEqual([renameDevice({ id: 'd1', name: 'Work phone' })]);
		expect(selectRenameDialog(state(harness))).toEqual({ show: false, deviceId: null, draft: '' });
	});

	it('Save with no name sends nothing, and the dialog stays open', () => {
		const harness = start();
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		harness.store.dispatch(renameDraftChanged({ text: '   ' }));
		harness.store.dispatch(renameDialogConfirmed());
		expect(sent(harness, renameDevice.type)).toEqual([]);
		expect(selectRenameDialog(state(harness)).show).toBe(true);
	});
});

describe('clean-up', () => {
	it('the dialog of a device that left the list closes, and a notice says so', () => {
		const harness = start();
		harness.store.dispatch(clockTicked({ now: 10_000 }));
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		harness.store.dispatch(deviceRemoved({ id: 'd1', items: [] }));
		expect(selectRenameDialog(state(harness)).show).toBe(false);
		expect(selectNotice(state(harness))).toEqual({ kind: NOTICES.deviceRemoved, hideAt: 14_000 });
	});

	it('the dialog stays open when a different device left the list', () => {
		const harness = start();
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		harness.store.dispatch(deviceRemoved({ id: 'd2', items: ['d1'] }));
		expect(selectRenameDialog(state(harness)).show).toBe(true);
		expect(selectNotice(state(harness))).toBeNull();
	});
});

describe('a deadline', () => {
	/** A harness with a notice on the screen that hides at 14 000. */
	function withNotice() {
		const harness = start();
		harness.store.dispatch(clockTicked({ now: 10_000 }));
		harness.store.dispatch(renameDialogRequested({ deviceId: 'd1' }));
		harness.store.dispatch(deviceRemoved({ id: 'd1', items: [] }));
		return harness;
	}

	it('the notice stays before its time', () => {
		const harness = withNotice();
		harness.store.dispatch(clockTicked({ now: 13_000 }));
		expect(selectNotice(state(harness))).not.toBeNull();
	});

	it('the notice hides at the tick that reaches its time', () => {
		const harness = withNotice();
		harness.store.dispatch(clockTicked({ now: 14_000 }));
		expect(selectNotice(state(harness))).toBeNull();
	});
});
