import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loc, makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { FAILURE_KINDS, isFailureAction, thrownFailure } from '@/store/failure';
import { setLocation } from '@/store/router/router.actions';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { LOADING_STATES } from '@/store/types';
import { addDevice as addDeviceApi } from '../api/addDevice';
import { fetchDevices as fetchDevicesApi } from '../api/fetchDevices';
import { renameDevice as renameDeviceApi } from '../api/renameDevice';
import type { RenameDeviceResult } from '../api/renameDevice';
import { unwatchDevices } from '../api/unwatchDevices';
import { watchDevices } from '../api/watchDevices';
import {
	addDevice,
	addDeviceFailure,
	addDeviceRequested,
	deviceEventReceived,
	deviceSeen,
	deviceSelected,
	deviceSelectionCleared,
	devicesInit,
	fetchDevices,
	fetchDevicesFailure,
	fetchDevicesOutdatedFailure,
	fetchDevicesSuccess,
	modelFilterChanged,
	renameDevice,
	renameDeviceFailure,
	searchChanged,
	watchDevicesFailure,
} from '../devices.actions';
import { listener } from '../devices.listener';
import { initialState } from '../devices.reducer';
import {
	selectAddStatus,
	selectDevice,
	selectDeviceIds,
	selectDevicesStatus,
	selectEventIds,
	selectFilteredDeviceIds,
	selectLastSequence,
	selectRenameFailure,
	selectSelectedDeviceId,
} from '../devices.selectors';
import { DEVICE_EVENT, RENAME_FAILURE } from '../types';
import type { Device, DeviceEvent, DevicesState, FetchDevicesSuccessPayload } from '../types';

vi.mock('../api/addDevice', () => ({ addDevice: vi.fn() }));
vi.mock('../api/fetchDevices', () => ({ fetchDevices: vi.fn() }));
vi.mock('../api/renameDevice', () => ({ renameDevice: vi.fn() }));
vi.mock('../api/unwatchDevices', () => ({ unwatchDevices: vi.fn() }));
vi.mock('../api/watchDevices', () => ({ watchDevices: vi.fn() }));

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };
const tablet: Device = { id: 'd2', name: 'Tablet', model: 'T3' };
const watch: Device = { id: 'd3', name: 'Watch', model: 'W1' };

const listOf = (...devices: Device[]): FetchDevicesSuccessPayload => ({
	items: devices.map((device) => device.id),
	byId: Object.fromEntries(devices.map((device) => [device.id, device])),
});

/** The listeners of the branch over a state with no wait after a typed character. */
function start(devices: Partial<DevicesState> = {}): TestHarness {
	return makeTestHarness(listener, { preloadedState: { devices: { ...initialState, searchWaitMs: 0, ...devices } } });
}

const loaded: Partial<DevicesState> = { status: LOADING_STATES.loaded, ...listOf(phone) };

const state = (harness: TestHarness) => harness.store.getState();
const count = (harness: TestHarness, type: string) => harness.dispatched.filter((action) => action.type === type).length;
const failures = (harness: TestHarness) => harness.dispatched.filter(isFailureAction);

/** A promise the test resolves or rejects by hand, for a call that is in flight while something else occurs. */
function deferred<T>() {
	let resolve: (value: T) => void = () => undefined;
	let reject: (reason: Error) => void = () => undefined;
	const promise = new Promise<T>((done, fail) => {
		resolve = done;
		reject = fail;
	});
	return { promise, resolve, reject };
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(fetchDevicesApi).mockResolvedValue(listOf(phone));
	vi.mocked(renameDeviceApi).mockResolvedValue({ ok: true, device: { ...phone, name: 'Work Phone' } });
	vi.mocked(addDeviceApi).mockResolvedValue(watch);
});

describe('local persistence', () => {
	/** The branch as an earlier visit saved it: a loaded list, in the middle of an add. */
	const saved: DevicesState = { ...initialState, ...listOf(phone, tablet), filteredItems: ['d1', 'd2'], status: LOADING_STATES.loaded, addStatus: LOADING_STATES.loading };

	it('the saved state of the branch comes back, and no request of the earlier visit comes back with it', () => {
		const harness = start();
		harness.store.dispatch(stateRestore({ state: { devices: saved }, savedAt: 1000 }));
		expect(count(harness, devicesInit.type)).toBe(1);
		expect(state(harness).devices).toEqual({ ...saved, status: LOADING_STATES.idle, addStatus: LOADING_STATES.idle });
	});

	it('with nothing saved for the branch, the state of the reducer stays', () => {
		const harness = start();
		const before = state(harness).devices;
		harness.store.dispatch(stateRestore({ state: {}, savedAt: null }));
		expect(count(harness, devicesInit.type)).toBe(0);
		expect(state(harness).devices).toEqual(before);
		expect(failures(harness)).toEqual([]);
	});

	it('the list page asks the server after a restore, and the answer goes in the place of the restored list', async () => {
		const harness = start();
		harness.store.dispatch(stateRestore({ state: { devices: saved }, savedAt: 1000 }));
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd2']);
		await settle();
		expect(fetchDevicesApi).toHaveBeenCalledTimes(1);
		expect(selectDevicesStatus(state(harness))).toBe(LOADING_STATES.loaded);
		expect(selectDeviceIds(state(harness))).toEqual(['d1']);
	});

	it('with no answer from the server, the restored list stays on the screen', async () => {
		vi.mocked(fetchDevicesApi).mockRejectedValue(new Error('offline'));
		const harness = start();
		harness.store.dispatch(stateRestore({ state: { devices: saved }, savedAt: 1000 }));
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();
		expect(selectDevicesStatus(state(harness))).toBe(LOADING_STATES.error);
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd2']);
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d1', 'd2']);
	});
});

describe('hydration from the address', () => {
	it('the list page asks for the list when the user arrives', async () => {
		const harness = start();
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();
		expect(selectDevicesStatus(state(harness))).toBe(LOADING_STATES.loaded);
		expect(selectDeviceIds(state(harness))).toEqual(['d1']);
	});

	it('it does not ask again when the list is there', async () => {
		const harness = start(loaded);
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();
		expect(fetchDevicesApi).not.toHaveBeenCalled();
	});

	it('another address asks for nothing', async () => {
		const harness = start();
		harness.store.dispatch(setLocation({ location: loc('/settings') }));
		await settle();
		expect(count(harness, fetchDevices.type)).toBe(0);
	});

	it('the page of one device asks for the list also: a link to it works with no visit to the list', async () => {
		const harness = start();
		harness.store.dispatch(setLocation({ location: loc('/devices/d1') }));
		await settle();
		expect(selectDeviceIds(state(harness))).toEqual(['d1']);
	});
});

describe('a selection from the address', () => {
	it('the address of a device stores its id', () => {
		const harness = start(loaded);
		harness.store.dispatch(setLocation({ location: loc('/devices/d1') }));
		expect(selectSelectedDeviceId(state(harness))).toBe('d1');
	});

	it('the same address again dispatches nothing', () => {
		const harness = start({ ...loaded, selectedId: 'd1' });
		harness.store.dispatch(setLocation({ location: loc('/devices/d1') }));
		harness.store.dispatch(setLocation({ location: loc('/devices/d1', '?tab=info') }));
		expect(count(harness, deviceSelected.type)).toBe(0);
	});

	it('the address of a different device stores the new id', () => {
		const harness = start({ status: LOADING_STATES.loaded, ...listOf(phone, tablet), selectedId: 'd1' });
		harness.store.dispatch(setLocation({ location: loc('/devices/d2') }));
		expect(selectSelectedDeviceId(state(harness))).toBe('d2');
	});

	it('an address that names no device clears the id one time', () => {
		const harness = start({ ...loaded, selectedId: 'd1' });
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		harness.store.dispatch(setLocation({ location: loc('/settings') }));
		expect(selectSelectedDeviceId(state(harness))).toBeNull();
		expect(count(harness, deviceSelectionCleared.type)).toBe(1);
	});
});

describe('a corrected address', () => {
	/** A harness whose router is on `path`, as the address bar is when the user opens that link. */
	async function at(path: string, devices: Partial<DevicesState> = {}): Promise<TestHarness> {
		const harness = start(devices);
		await harness.router.navigate(path);
		harness.store.dispatch(setLocation({ location: loc(path) }));
		await settle();
		return harness;
	}
	const address = (harness: TestHarness) => harness.router.state.location.pathname;

	it('a device that the loaded list does not have: the address is replaced with the list page', async () => {
		const harness = await at('/devices/d9', loaded);
		expect(address(harness)).toBe('/devices');
	});

	it('the wrong address does not stay in the history: Back goes to the page before it', async () => {
		const harness = await at('/devices/d9', loaded);
		await harness.router.navigate(-1);
		expect(address(harness)).toBe('/');
	});

	it('the list is not there yet: the address stays until the list arrives, and then it is corrected', async () => {
		const list = deferred<FetchDevicesSuccessPayload>();
		vi.mocked(fetchDevicesApi).mockReturnValue(list.promise);
		const harness = await at('/devices/d9');
		expect(address(harness)).toBe('/devices/d9');
		list.resolve(listOf(phone));
		await settle();
		expect(address(harness)).toBe('/devices');
	});

	it('a device of the list: the address stays', async () => {
		const harness = await at('/devices/d1', loaded);
		expect(address(harness)).toBe('/devices/d1');
	});

	it('the feed removes the device of the page: the address goes to the list page', async () => {
		const harness = await at('/devices/d1', loaded);
		harness.store.dispatch(deviceEventReceived({ event: { sequence: 1, kind: DEVICE_EVENT.removed, deviceId: 'd1', at: 0 } }));
		await settle();
		expect(address(harness)).toBe('/devices');
	});
});

describe('a listener navigates', () => {
	it('after the add, the address is the page of the new device', async () => {
		const harness = start(loaded);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		expect(harness.router.state.location.pathname).toBe('/devices/d3');
	});

	it('a failed add leaves the address as it is', async () => {
		vi.mocked(addDeviceApi).mockRejectedValue(new Error('network'));
		const harness = start(loaded);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		expect(harness.router.state.location.pathname).toBe('/');
	});
});

describe('typed text', () => {
	it('characters that come one after the other give one request, for the last text', async () => {
		const harness = start(loaded);
		harness.store.dispatch(searchChanged({ text: 't' }));
		harness.store.dispatch(searchChanged({ text: 'ta' }));
		harness.store.dispatch(searchChanged({ text: 'tab' }));
		await settle();
		expect(count(harness, fetchDevices.type)).toBe(1);
		expect(fetchDevicesApi).toHaveBeenCalledTimes(1);
		expect(fetchDevicesApi).toHaveBeenCalledWith('tab');
	});
});

describe('a list from the server', () => {
	it('stores the list that the api function returns', async () => {
		const harness = start();
		vi.mocked(fetchDevicesApi).mockResolvedValue(listOf(phone, tablet));
		harness.store.dispatch(fetchDevices());
		await settle();
		expect(harness.dispatched.filter(fetchDevicesSuccess.match)).toHaveLength(1);
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd2']);
		expect(failures(harness)).toEqual([]);
	});

	it('a call that throws dispatches its failure, and the list is marked as failed', async () => {
		const harness = start();
		const error = new Error('fetchDevices: http 500');
		vi.mocked(fetchDevicesApi).mockRejectedValue(error);
		harness.store.dispatch(fetchDevices());
		await settle();
		expect(harness.dispatched.filter(fetchDevicesFailure.match)).toEqual([fetchDevicesFailure({ failure: thrownFailure('devices/fetchDevices', error) })]);
		expect(selectDevicesStatus(state(harness))).toBe(LOADING_STATES.error);
	});

	it('an answer for text that the user changed is dropped', async () => {
		const harness = start(loaded);
		const first = deferred<FetchDevicesSuccessPayload>();
		const second = deferred<FetchDevicesSuccessPayload>();
		vi.mocked(fetchDevicesApi).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

		harness.store.dispatch(searchChanged({ text: 'p' }));
		await settle();
		harness.store.dispatch(searchChanged({ text: 't' }));
		await settle();
		expect(fetchDevicesApi).toHaveBeenCalledTimes(2);

		second.resolve(listOf(tablet));
		await settle();
		first.resolve(listOf(phone));
		await settle();
		expect(selectDeviceIds(state(harness))).toEqual(['d2']);
		expect(harness.dispatched.filter(fetchDevicesSuccess.match)).toHaveLength(1);
	});

	it('a failure for text that the user changed is an outdated failure, and the list of the newer text stays', async () => {
		const harness = start(loaded);
		const first = deferred<FetchDevicesSuccessPayload>();
		const second = deferred<FetchDevicesSuccessPayload>();
		vi.mocked(fetchDevicesApi).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

		harness.store.dispatch(searchChanged({ text: 'p' }));
		await settle();
		harness.store.dispatch(searchChanged({ text: 't' }));
		await settle();

		second.resolve(listOf(tablet));
		await settle();
		const error = new Error('fetchDevices: http 500');
		first.reject(error);
		await settle();
		expect(harness.dispatched).toContainEqual(fetchDevicesOutdatedFailure({ failure: thrownFailure('devices/fetchDevices', error) }));
		expect(harness.dispatched.filter(fetchDevicesFailure.match)).toHaveLength(0);
		expect(selectDevicesStatus(state(harness))).toBe(LOADING_STATES.loaded);
		expect(selectDeviceIds(state(harness))).toEqual(['d2']);
	});
});

describe('an optimistic rename', () => {
	it('the new name shows before the server answers', async () => {
		const harness = start(loaded);
		const call = deferred<RenameDeviceResult>();
		vi.mocked(renameDeviceApi).mockReturnValue(call.promise);
		harness.store.dispatch(renameDevice({ id: 'd1', name: 'Work phone' }));
		expect(selectDevice(state(harness), 'd1')?.name).toBe('Work phone');
		call.resolve({ ok: true, device: { ...phone, name: 'Work Phone' } });
		await settle();
		expect(selectDevice(state(harness), 'd1')?.name).toBe('Work Phone');
	});

	it('a name that is taken is an answer: the old device comes back, and the failure carries the reason of the server', async () => {
		const harness = start(loaded);
		vi.mocked(renameDeviceApi).mockResolvedValue({ ok: false, reason: RENAME_FAILURE.nameTaken });
		harness.store.dispatch(renameDevice({ id: 'd1', name: 'Tablet' }));
		await settle();
		expect(selectDevice(state(harness), 'd1')).toEqual(phone);
		expect(selectRenameFailure(state(harness))).toEqual({ id: 'd1', reason: RENAME_FAILURE.nameTaken });
		const failure = { kind: FAILURE_KINDS.failure, where: 'devices/renameDevice', reason: RENAME_FAILURE.nameTaken };
		expect(failures(harness)).toEqual([renameDeviceFailure({ id: 'd1', failure, restore: phone })]);
	});

	it('a call that throws dispatches its failure, and the old device comes back', async () => {
		const harness = start(loaded);
		const error = new Error('renameDevice: http 500');
		vi.mocked(renameDeviceApi).mockRejectedValue(error);
		harness.store.dispatch(renameDevice({ id: 'd1', name: 'Work phone' }));
		await settle();
		expect(harness.dispatched).toContainEqual(renameDeviceFailure({ id: 'd1', failure: thrownFailure('devices/renameDevice', error), restore: phone }));
		expect(selectDevice(state(harness), 'd1')).toEqual(phone);
		expect(selectRenameFailure(state(harness))).toEqual({ id: 'd1', reason: RENAME_FAILURE.failed });
	});

	it('a failure does not put the old device back over a later rename', async () => {
		const harness = start(loaded);
		const first = deferred<RenameDeviceResult>();
		vi.mocked(renameDeviceApi)
			.mockReturnValueOnce(first.promise)
			.mockResolvedValueOnce({ ok: true, device: { ...phone, name: 'Second' } });

		harness.store.dispatch(renameDevice({ id: 'd1', name: 'First' }));
		harness.store.dispatch(renameDevice({ id: 'd1', name: 'Second' }));
		await settle();
		first.reject(new Error('renameDevice: http 500'));
		await settle();
		expect(selectDevice(state(harness), 'd1')?.name).toBe('Second');
	});

	it('two renames that fail, the later one first, give the first device back', async () => {
		const harness = start(loaded);
		const first = deferred<RenameDeviceResult>();
		const second = deferred<RenameDeviceResult>();
		vi.mocked(renameDeviceApi).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

		harness.store.dispatch(renameDevice({ id: 'd1', name: 'First' }));
		harness.store.dispatch(renameDevice({ id: 'd1', name: 'Second' }));
		second.reject(new Error('renameDevice: http 500'));
		await settle();
		expect(selectDevice(state(harness), 'd1')?.name).toBe('First');
		first.reject(new Error('renameDevice: http 500'));
		await settle();
		expect(selectDevice(state(harness), 'd1')).toEqual(phone);
	});
});

describe('a filtered list', () => {
	it('a list from the server shows each device while no model is chosen', async () => {
		const harness = start();
		harness.store.dispatch(fetchDevicesSuccess(listOf(phone, tablet)));
		await settle();
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d1', 'd2']);
	});

	it('a chosen model shows the devices of that model only', async () => {
		const harness = start(loaded);
		harness.store.dispatch(fetchDevicesSuccess(listOf(phone, tablet)));
		harness.store.dispatch(modelFilterChanged({ model: 'T3' }));
		await settle();
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d2']);
	});

	it('a new list from the server goes through the chosen model again', async () => {
		const harness = start({ modelFilter: 'W1' });
		harness.store.dispatch(fetchDevicesSuccess(listOf(phone, watch)));
		await settle();
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d3']);
	});
});

describe('a second request', () => {
	it('a second tap while the first add is in flight sends no second call', async () => {
		const harness = start(loaded);
		const call = deferred<Device>();
		vi.mocked(addDeviceApi).mockReturnValue(call.promise);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		expect(count(harness, addDevice.type)).toBe(1);
		expect(addDeviceApi).toHaveBeenCalledTimes(1);
		expect(failures(harness)).toEqual([]);

		call.resolve(watch);
		await settle();
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd3']);
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d1', 'd3']);
	});

	it('a request after the first add ended goes to the server', async () => {
		const harness = start(loaded);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		vi.mocked(addDeviceApi).mockResolvedValue(tablet);
		harness.store.dispatch(addDeviceRequested({ name: 'Tablet', model: 'T3' }));
		await settle();
		expect(addDeviceApi).toHaveBeenCalledTimes(2);
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd3', 'd2']);
	});

	it('a device that the list holds already is not added a second time', async () => {
		const harness = start(loaded);
		const call = deferred<Device>();
		vi.mocked(addDeviceApi).mockReturnValue(call.promise);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		harness.store.dispatch(fetchDevicesSuccess(listOf(phone, watch)));
		call.resolve(watch);
		await settle();
		expect(selectDeviceIds(state(harness))).toEqual(['d1', 'd3']);
	});

	it('an add that throws dispatches its failure, and the next request can go', async () => {
		const harness = start(loaded);
		const error = new Error('addDevice: http 500');
		vi.mocked(addDeviceApi).mockRejectedValueOnce(error);
		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		expect(harness.dispatched).toContainEqual(addDeviceFailure({ failure: thrownFailure('devices/addDevice', error) }));
		expect(selectAddStatus(state(harness))).toBe(LOADING_STATES.error);

		harness.store.dispatch(addDeviceRequested({ name: 'Watch', model: 'W1' }));
		await settle();
		expect(selectAddStatus(state(harness))).toBe(LOADING_STATES.loaded);
	});
});

describe('a live feed', () => {
	const seen = (sequence: number, deviceId: string, at: number): DeviceEvent => ({ sequence, kind: DEVICE_EVENT.seen, deviceId, at });
	const removed = (sequence: number, deviceId: string): DeviceEvent => ({ sequence, kind: DEVICE_EVENT.removed, deviceId, at: 0 });

	it('the feed opens when the user arrives on the list page, and each event comes into the store', async () => {
		const harness = start(loaded);
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();
		expect(watchDevices).toHaveBeenCalledTimes(1);
		const [onEvent] = vi.mocked(watchDevices).mock.calls[0];
		onEvent(seen(1, 'd1', 5000));
		expect(state(harness).devices.lastSeenById).toEqual({ d1: 5000 });
		expect(selectLastSequence(state(harness))).toBe(1);
	});

	it('the feed closes when the user leaves the list page', async () => {
		const harness = start(loaded);
		harness.store.dispatch(setLocation({ location: loc('/settings') }));
		await settle();
		expect(unwatchDevices).toHaveBeenCalledTimes(1);
		expect(watchDevices).not.toHaveBeenCalled();
	});

	it('an event that the feed sends again changes nothing and is not reported', () => {
		const harness = start({ ...loaded, lastSequence: 5, lastSeenById: { d1: 5000 } });
		harness.store.dispatch(deviceEventReceived({ event: seen(5, 'd1', 9000) }));
		expect(count(harness, deviceSeen.type)).toBe(0);
		expect(state(harness).devices.lastSeenById).toEqual({ d1: 5000 });
		expect(failures(harness)).toEqual([]);
	});

	it('an accepted event goes into the log one time: the same event again adds nothing', () => {
		const harness = start({ ...loaded, lastSequence: 5 });
		harness.store.dispatch(deviceEventReceived({ event: seen(6, 'd1', 9000) }));
		harness.store.dispatch(deviceEventReceived({ event: seen(6, 'd1', 9000) }));
		expect(selectEventIds(state(harness))).toEqual(['6']);
		expect(state(harness).devices.eventById['6']).toEqual(seen(6, 'd1', 9000));
	});

	it('an event for a second device changes only that device', () => {
		const harness = start({ status: LOADING_STATES.loaded, ...listOf(phone, tablet), lastSequence: 1, lastSeenById: { d1: 5000 } });
		harness.store.dispatch(deviceEventReceived({ event: seen(2, 'd2', 7000) }));
		expect(state(harness).devices.lastSeenById).toEqual({ d1: 5000, d2: 7000 });
	});

	it('a device that the feed removes leaves the list and the list on the screen', () => {
		const harness = start({ status: LOADING_STATES.loaded, ...listOf(phone, tablet), filteredItems: ['d1', 'd2'], lastSeenById: { d1: 5000 } });
		harness.store.dispatch(deviceEventReceived({ event: removed(1, 'd1') }));
		expect(selectDeviceIds(state(harness))).toEqual(['d2']);
		expect(selectDevice(state(harness), 'd1')).toBeNull();
		expect(selectFilteredDeviceIds(state(harness))).toEqual(['d2']);
		expect(state(harness).devices.lastSeenById).toEqual({});
	});

	it('a message that is not an event dispatches a failure', async () => {
		const harness = start(loaded);
		harness.store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();
		const [, onError] = vi.mocked(watchDevices).mock.calls[0];
		const wrong = new Error('watchDevices: the message is not an event');
		onError(wrong);
		expect(harness.dispatched).toContainEqual(watchDevicesFailure({ failure: thrownFailure('devices/watchDevices', wrong) }));
		expect(selectLastSequence(state(harness))).toBe(0);
	});
});
