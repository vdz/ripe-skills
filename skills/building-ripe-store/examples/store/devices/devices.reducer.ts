import { createReducer } from '@reduxjs/toolkit';
import { LOADING_STATES } from '@/store/types';
import {
	addDevice,
	addDeviceFailure,
	addDeviceSuccess,
	deviceEventAccepted,
	deviceRemoved,
	deviceSeen,
	deviceSelected,
	deviceSelectionCleared,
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
} from './devices.actions';
import type { DevicesState } from './types';

export const initialState: DevicesState = {
	status: LOADING_STATES.idle,
	items: [],
	byId: {},
	selectedId: null,
	filteredItems: [],
	modelFilter: null,
	search: '',
	searchWaitMs: 300,
	renameFailure: null,
	addStatus: LOADING_STATES.idle,
	lastSequence: 0,
	eventItems: [],
	eventById: {},
	eventsMax: 50,
	lastSeenById: {},
	onlineForMs: 60_000,
};

// Each case stores fields of its payload. An `if` here tests only that a device is present, that the log is longer than its maximum,
// or that a failure is for the search that the state holds.
export const devicesReducer = createReducer(initialState, (builder) => {
	builder
		.addCase(devicesInit, (_state, action) => action.payload)
		.addCase(searchChanged, (state, action) => {
			state.search = action.payload.text;
		})
		.addCase(fetchDevices, (state) => {
			state.status = LOADING_STATES.loading;
		})
		.addCase(fetchDevicesSuccess, (state, action) => {
			state.status = LOADING_STATES.loaded;
			state.items = action.payload.items;
			state.byId = action.payload.byId;
		})
		// A failure for text that the user changed since is not the failure of the list that the state asks for.
		.addCase(fetchDevicesFailure, (state) => {
			state.status = LOADING_STATES.error;
		})
		.addCase(deviceSelected, (state, action) => {
			state.selectedId = action.payload.id;
		})
		.addCase(deviceSelectionCleared, (state) => {
			state.selectedId = null;
		})
		// The optimistic write: the screen shows the new name at once.
		.addCase(renameDevice, (state, action) => {
			state.renameFailure = null;
			const device = state.byId[action.payload.id];
			if (device) device.name = action.payload.name;
		})
		// The server answered: its record replaces the optimistic one.
		.addCase(renameDeviceSuccess, (state, action) => {
			const { device } = action.payload;
			if (state.byId[device.id]) state.byId[device.id] = device;
		})
		// The rename did not go through: the listener sends what to put back.
		.addCase(renameDeviceFailure, (state, action) => {
			const { id, failure, restore } = action.payload;
			state.renameFailure = { id, reason: failure.reason };
			if (restore) state.byId[id] = restore;
		})
		// The filter: the case stores the choice. It does not filter.
		.addCase(modelFilterChanged, (state, action) => {
			state.modelFilter = action.payload.model;
		})
		// The listener computed the list that the screen shows.
		.addCase(devicesFiltered, (state, action) => {
			state.filteredItems = action.payload.filteredItems;
		})
		.addCase(addDevice, (state) => {
			state.addStatus = LOADING_STATES.loading;
		})
		// The listener made the new list of ids, so the case only assigns.
		.addCase(addDeviceSuccess, (state, action) => {
			const { device, items } = action.payload;
			state.addStatus = LOADING_STATES.loaded;
			state.items = items;
			state.byId[device.id] = device;
		})
		.addCase(addDeviceFailure, (state) => {
			state.addStatus = LOADING_STATES.error;
		})
		// The live feed: the listener let the event through, and sent one action for what the event says.
		// The case adds the event to the log, and it keeps the log inside its maximum: the oldest events go, each with its record.
		.addCase(deviceEventAccepted, (state, action) => {
			const { id, event } = action.payload;
			state.lastSequence = event.sequence;
			state.eventItems.push(id);
			state.eventById[id] = event;
			const extra = state.eventItems.length - state.eventsMax;
			if (extra > 0) for (const old of state.eventItems.splice(0, extra)) delete state.eventById[old];
		})
		.addCase(deviceSeen, (state, action) => {
			const { id, at } = action.payload;
			if (state.byId[id]) state.lastSeenById[id] = at;
		})
		.addCase(deviceRemoved, (state, action) => {
			const { id, items } = action.payload;
			state.items = items;
			delete state.byId[id];
			delete state.lastSeenById[id];
		});
});
