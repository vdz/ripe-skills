import { describe, expect, it } from 'vitest';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { FAILURE_KINDS, thrownFailure } from '@/store/failure';
import { clockTicked } from '@/store/clock/clock.actions';
import {
	deviceSeen,
	deviceSelected,
	devicesFiltered,
	fetchDevices,
	fetchDevicesFailure,
	fetchDevicesSuccess,
	renameDeviceFailure,
	searchChanged,
} from '../devices.actions';
import {
	selectDevicesScreen,
	selectIsOnline,
	selectModels,
	selectSeenOpacity,
	selectSelectedDevice,
	selectSelectedRenameFailure,
} from '../devices.selectors';
import type { Device } from '../types';

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };
const tablet: Device = { id: 'd2', name: 'Tablet', model: 'T3' };
const spare: Device = { id: 'd3', name: 'Spare phone', model: 'P9' };

describe('selectModels', () => {
	it('gives each model of the list one time, in the order of the alphabet', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d2', 'd1', 'd3'], byId: { d1: phone, d2: tablet, d3: spare } }));
		expect(selectModels(store.getState())).toEqual(['P9', 'T3']);
	});

	it('gives the same array again while the list is the same', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		const before = selectModels(store.getState());
		store.dispatch(searchChanged({ text: 'pho' }));
		expect(selectModels(store.getState())).toBe(before);
	});
});

describe('selectIsOnline', () => {
	it('is true while the server saw the device not long ago, and false after that time', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(deviceSeen({ id: 'd1', at: 10_000 }));
		store.dispatch(clockTicked({ now: 69_000 }));
		expect(selectIsOnline(store.getState(), 'd1')).toBe(true);
		store.dispatch(clockTicked({ now: 70_000 }));
		expect(selectIsOnline(store.getState(), 'd1')).toBe(false);
	});

	it('is false for a device that the server did not see', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		expect(selectIsOnline(store.getState(), 'd1')).toBe(false);
	});
});

describe('selectSelectedDevice', () => {
	it('is the device that the address names', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(deviceSelected({ id: 'd1' }));
		expect(selectSelectedDevice(store.getState())).toEqual(phone);
	});

	it('is null while the address names no device', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		expect(selectSelectedDevice(store.getState())).toBeNull();
	});

	it('is null while the list does not have the device', () => {
		const { store } = makeTestHarness();
		store.dispatch(deviceSelected({ id: 'd1' }));
		expect(selectSelectedDevice(store.getState())).toBeNull();
	});
});

describe('selectSelectedRenameFailure', () => {
	it('is the reason of the last failed rename of the device that the address names', () => {
		const { store } = makeTestHarness();
		store.dispatch(deviceSelected({ id: 'd1' }));
		store.dispatch(renameDeviceFailure({ id: 'd1', failure: { kind: FAILURE_KINDS.failure, where: 'devices/renameDevice', reason: 'nameTaken' }, restore: null }));
		expect(selectSelectedRenameFailure(store.getState())).toBe('nameTaken');
	});

	it('is null for the failed rename of another device', () => {
		const { store } = makeTestHarness();
		store.dispatch(deviceSelected({ id: 'd1' }));
		store.dispatch(renameDeviceFailure({ id: 'd2', failure: thrownFailure('devices/renameDevice', new Error('http 500')), restore: null }));
		expect(selectSelectedRenameFailure(store.getState())).toBeNull();
	});

	it('is null with no failed rename', () => {
		const { store } = makeTestHarness();
		store.dispatch(deviceSelected({ id: 'd1' }));
		expect(selectSelectedRenameFailure(store.getState())).toBeNull();
	});
});

describe('selectDevicesScreen', () => {
	it('is loading before the first list comes', () => {
		const { store } = makeTestHarness();
		expect(selectDevicesScreen(store.getState())).toBe('loading');
		store.dispatch(fetchDevices());
		expect(selectDevicesScreen(store.getState())).toBe('loading');
	});

	it('is failed when the list did not come', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesFailure({ failure: thrownFailure('devices/fetchDevices', new Error('http 500')) }));
		expect(selectDevicesScreen(store.getState())).toBe('failed');
	});

	it('is empty when the user has no device', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: [], byId: {} }));
		expect(selectDevicesScreen(store.getState())).toBe('empty');
	});

	it('is the list when the list has a device to show', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(devicesFiltered({ filteredItems: ['d1'] }));
		expect(selectDevicesScreen(store.getState())).toBe('list');
	});

	it('stays the list while a new search is on its way', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(devicesFiltered({ filteredItems: ['d1'] }));
		store.dispatch(searchChanged({ text: 'pho' }));
		store.dispatch(fetchDevices());
		expect(selectDevicesScreen(store.getState())).toBe('list');
	});

	it('is noMatch when no device matches the search', () => {
		const { store } = makeTestHarness();
		store.dispatch(searchChanged({ text: 'watch' }));
		store.dispatch(fetchDevicesSuccess({ items: [], byId: {} }));
		expect(selectDevicesScreen(store.getState())).toBe('noMatch');
	});

	it('is noMatch when the filter hides each device', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(devicesFiltered({ filteredItems: [] }));
		expect(selectDevicesScreen(store.getState())).toBe('noMatch');
	});
});

describe('selectSeenOpacity', () => {
	it('goes from 1 to 0 while the time since the server saw the device grows', () => {
		const { store } = makeTestHarness();
		store.dispatch(fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		store.dispatch(deviceSeen({ id: 'd1', at: 10_000 }));
		store.dispatch(clockTicked({ now: 10_000 }));
		expect(selectSeenOpacity(store.getState(), 'd1')).toBe('1');
		store.dispatch(clockTicked({ now: 40_000 }));
		expect(selectSeenOpacity(store.getState(), 'd1')).toBe('0.5');
		store.dispatch(clockTicked({ now: 90_000 }));
		expect(selectSeenOpacity(store.getState(), 'd1')).toBe('0');
	});

	it('is 0 for a device that the server did not see', () => {
		const { store } = makeTestHarness();
		expect(selectSeenOpacity(store.getState(), 'd1')).toBe('0');
	});
});
