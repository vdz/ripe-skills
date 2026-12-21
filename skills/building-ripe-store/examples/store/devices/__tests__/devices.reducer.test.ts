import { describe, expect, it } from 'vitest';
import { FAILURE_KINDS, thrownFailure } from '@/store/failure';
import { LOADING_STATES } from '@/store/types';
import {
	addDevice,
	addDeviceFailure,
	addDeviceSuccess,
	deviceEventAccepted,
	deviceRemoved,
	deviceSeen,
	devicesFiltered,
	devicesInit,
	fetchDevices,
	fetchDevicesFailure,
	fetchDevicesSuccess,
	modelFilterChanged,
	renameDevice,
	renameDeviceFailure,
	renameDeviceSuccess,
	searchChanged,
} from '../devices.actions';
import { devicesReducer, initialState } from '../devices.reducer';
import { DEVICE_EVENT, RENAME_FAILURE } from '../types';
import type { Device, DevicesState } from '../types';

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };

const withPhone: DevicesState = { ...initialState, status: LOADING_STATES.loaded, items: ['d1'], byId: { d1: phone } };
const nameTaken = { kind: FAILURE_KINDS.failure, where: 'devices/renameDevice', reason: RENAME_FAILURE.nameTaken };

describe('devicesReducer', () => {
	it('starts idle, with no devices and an empty search', () => {
		expect(devicesReducer(undefined, { type: '@@init' })).toEqual(initialState);
	});

	it('devicesInit puts the state of the payload in the place of the state', () => {
		expect(devicesReducer(initialState, devicesInit(withPhone))).toEqual(withPhone);
	});

	it('searchChanged stores the text', () => {
		expect(devicesReducer(initialState, searchChanged({ text: 'pho' })).search).toBe('pho');
	});

	it('fetchDevices marks the list as loading', () => {
		expect(devicesReducer(initialState, fetchDevices()).status).toBe(LOADING_STATES.loading);
	});

	it('fetchDevicesSuccess stores the list of the payload', () => {
		const state = devicesReducer(initialState, fetchDevicesSuccess({ items: ['d1'], byId: { d1: phone } }));
		expect(state.status).toBe(LOADING_STATES.loaded);
		expect(state.items).toEqual(['d1']);
		expect(state.byId).toEqual({ d1: phone });
	});

	it('fetchDevicesFailure marks the list as failed and keeps the devices', () => {
		const state = devicesReducer(withPhone, fetchDevicesFailure({ failure: thrownFailure('devices/fetchDevices', new Error('http 500')) }));
		expect(state.status).toBe(LOADING_STATES.error);
		expect(state.byId).toEqual({ d1: phone });
	});

	it('renameDevice writes the new name at once and clears the last failure', () => {
		const failed: DevicesState = { ...withPhone, renameFailure: { id: 'd1', reason: RENAME_FAILURE.failed } };
		const state = devicesReducer(failed, renameDevice({ id: 'd1', name: 'Work phone' }));
		expect(state.byId.d1).toEqual({ ...phone, name: 'Work phone' });
		expect(state.renameFailure).toBeNull();
	});

	it('renameDevice for a device that is not in the list writes no device', () => {
		expect(devicesReducer(withPhone, renameDevice({ id: 'gone', name: 'x' })).byId).toEqual({ d1: phone });
	});

	it('renameDeviceSuccess stores the device of the server', () => {
		const fromServer: Device = { ...phone, name: 'Work Phone' };
		expect(devicesReducer(withPhone, renameDeviceSuccess({ device: fromServer })).byId.d1).toBe(fromServer);
	});

	it('renameDeviceFailure puts the kept device back and stores the reason', () => {
		const renamed: DevicesState = { ...withPhone, byId: { d1: { ...phone, name: 'Work phone' } } };
		const state = devicesReducer(renamed, renameDeviceFailure({ id: 'd1', failure: nameTaken, restore: phone }));
		expect(state.byId.d1).toBe(phone);
		expect(state.renameFailure).toEqual({ id: 'd1', reason: RENAME_FAILURE.nameTaken });
	});

	it('renameDeviceFailure with nothing to put back keeps the device as it is', () => {
		const renamed: DevicesState = { ...withPhone, byId: { d1: { ...phone, name: 'Newer name' } } };
		const state = devicesReducer(renamed, renameDeviceFailure({ id: 'd1', failure: thrownFailure('devices/renameDevice', new Error('http 500')), restore: null }));
		expect(state.byId.d1.name).toBe('Newer name');
		expect(state.renameFailure).toEqual({ id: 'd1', reason: RENAME_FAILURE.failed });
	});

	it('modelFilterChanged stores the choice and does not filter', () => {
		const state = devicesReducer(withPhone, modelFilterChanged({ model: 'T3' }));
		expect(state.modelFilter).toBe('T3');
		expect(state.filteredItems).toEqual([]);
	});

	it('devicesFiltered stores the list of the payload', () => {
		expect(devicesReducer(withPhone, devicesFiltered({ filteredItems: ['d1'] })).filteredItems).toEqual(['d1']);
	});

	it('addDevice marks the add as in flight', () => {
		expect(devicesReducer(withPhone, addDevice({ name: 'Watch', model: 'W1' })).addStatus).toBe(LOADING_STATES.loading);
	});

	it('addDeviceSuccess stores the device and the list of ids of the payload', () => {
		const watch: Device = { id: 'd3', name: 'Watch', model: 'W1' };
		const state = devicesReducer(withPhone, addDeviceSuccess({ device: watch, items: ['d1', 'd3'] }));
		expect(state.addStatus).toBe(LOADING_STATES.loaded);
		expect(state.items).toEqual(['d1', 'd3']);
		expect(state.byId.d3).toBe(watch);
	});

	it('addDeviceFailure marks the add as failed and keeps the list', () => {
		const state = devicesReducer(withPhone, addDeviceFailure({ failure: thrownFailure('devices/addDevice', new Error('http 500')) }));
		expect(state.addStatus).toBe(LOADING_STATES.error);
		expect(state.items).toEqual(['d1']);
	});

	const eventOf = (sequence: number) => ({ id: String(sequence), event: { sequence, kind: DEVICE_EVENT.seen, deviceId: 'd1', at: sequence * 1000 } });

	it('deviceEventAccepted stores the number of the event, and adds the event to the log', () => {
		const state = devicesReducer(withPhone, deviceEventAccepted(eventOf(7)));
		expect(state.lastSequence).toBe(7);
		expect(state.eventItems).toEqual(['7']);
		expect(state.eventById['7']).toEqual(eventOf(7).event);
	});

	it('deviceEventAccepted keeps the log inside its maximum: the oldest event goes, with its record', () => {
		let state = { ...withPhone, eventsMax: 2 };
		for (const sequence of [1, 2, 3]) state = devicesReducer(state, deviceEventAccepted(eventOf(sequence)));
		expect(state.eventItems).toEqual(['2', '3']);
		expect(Object.keys(state.eventById)).toEqual(['2', '3']);
	});

	it('deviceSeen stores the time for a device of the list', () => {
		expect(devicesReducer(withPhone, deviceSeen({ id: 'd1', at: 5000 })).lastSeenById).toEqual({ d1: 5000 });
	});

	it('deviceSeen stores nothing for a device that is not in the list', () => {
		expect(devicesReducer(withPhone, deviceSeen({ id: 'd9', at: 5000 })).lastSeenById).toEqual({});
	});

	it('deviceRemoved stores the list of ids of the payload and takes the device out', () => {
		const state = devicesReducer({ ...withPhone, lastSeenById: { d1: 5000 } }, deviceRemoved({ id: 'd1', items: [] }));
		expect(state.items).toEqual([]);
		expect(state.byId).toEqual({});
		expect(state.lastSeenById).toEqual({});
	});
});
