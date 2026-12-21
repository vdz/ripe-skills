import { isAnyOf } from '@reduxjs/toolkit';
import { matchPath } from 'react-router-dom';
import { filterDevices } from '@/lib/utils/devices/filterDevices';
import { FAILURE_KINDS, thrownFailure } from '@/store/failure';
import { keepBefore } from '@/store/optimistic';
import { setLocation } from '@/store/router/router.actions';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { LOADING_STATES } from '@/store/types';
import type { Listener } from '@/store/types';
import { latestRun } from '@/store/waits';
import { addDevice as addDeviceApi } from './api/addDevice';
import { fetchDevices as fetchDevicesApi } from './api/fetchDevices';
import { renameDevice as renameDeviceApi } from './api/renameDevice';
import { unwatchDevices } from './api/unwatchDevices';
import { watchDevices } from './api/watchDevices';
import {
	addDevice,
	addDeviceFailure,
	addDeviceRequested,
	addDeviceSuccess,
	deviceEventAccepted,
	deviceEventReceived,
	deviceRemoved,
	deviceSeen,
	deviceSelected,
	deviceSelectionCleared,
	devicesFiltered,
	devicesInit,
	fetchDevices,
	fetchDevicesFailure,
	fetchDevicesOutdatedFailure,
	fetchDevicesSuccess,
	modelFilterChanged,
	renameDevice,
	renameDeviceFailure,
	renameDeviceSuccess,
	searchChanged,
	watchDevicesFailure,
} from './devices.actions';
import {
	selectAddStatus,
	selectDevice,
	selectDeviceIds,
	selectDevicesSearch,
	selectDevicesStatus,
	selectLastSequence,
	selectModelFilter,
	selectSearchWaitMs,
	selectSelectedDeviceId,
} from './devices.selectors';
import { DEVICE_EVENT } from './types';

export const listener: Listener[] = [
	// ── LOCAL PERSISTENCE: the state of the branch that an earlier visit saved comes back through one action. ──
	// No request of that visit comes back with it: each status starts as idle, so the page asks the server again.
	{
		actionCreator: stateRestore,
		effect: (action, api) => {
			if (!stateRestore.match(action)) return;
			const saved = action.payload.state.devices;
			// expected: nothing saved for this branch, so the state of the reducer stays
			if (!saved) return;
			api.dispatch(devicesInit({ ...saved, status: LOADING_STATES.idle, addStatus: LOADING_STATES.idle }));
		},
	},

	// ── HYDRATION FROM THE ADDRESS: the list page and the page of one device get the list when the user arrives. ──
	{
		actionCreator: setLocation,
		effect: (action, api) => {
			if (!setLocation.match(action)) return;
			const { pathname } = action.payload.location;
			if (!matchPath('/devices', pathname) && !matchPath('/devices/:deviceId', pathname)) return;
			// The condition of this page: it asks one time. A page that must show new data on each visit has no such line.
			if (selectDevicesStatus(api.getState()) !== LOADING_STATES.idle) return;
			api.dispatch(fetchDevices());
		},
	},

	// ── A SELECTION FROM THE ADDRESS: `/devices/<id>` names a device. This entry stores the id, and a component reads the state. ──
	{
		actionCreator: setLocation,
		effect: (action, api) => {
			if (!setLocation.match(action)) return;
			const id = matchPath('/devices/:deviceId', action.payload.location.pathname)?.params.deviceId ?? null;
			// `setLocation` comes for each change of the location: the entry dispatches only when the state says something different
			if (id === selectSelectedDeviceId(api.getState())) return;
			if (id === null) api.dispatch(deviceSelectionCleared());
			else api.dispatch(deviceSelected({ id }));
		},
	},
	// ── A CORRECTED ADDRESS: the address names a device that the loaded list does not have. The entry replaces the address, so Back does not return to it. ──
	{
		matcher: isAnyOf(deviceSelected, fetchDevicesSuccess, deviceRemoved),
		effect: async (_action, api) => {
			const state = api.getState();
			const id = selectSelectedDeviceId(state);
			if (id === null || selectDevicesStatus(state) !== LOADING_STATES.loaded || selectDevice(state, id) !== null) return;
			await api.extra.router.navigate('/devices', { replace: true });
		},
	},

	// ── TYPED TEXT: the characters come one after the other, and only the last text goes to the server. ──
	{
		actionCreator: searchChanged,
		effect: async (_action, api) => {
			await latestRun(api, selectSearchWaitMs(api.getState()));
			api.dispatch(fetchDevices());
		},
	},

	// ── A LIST FROM THE SERVER: the api function throws when the call fails. ──
	{
		actionCreator: fetchDevices,
		effect: async (_action, api) => {
			const search = selectDevicesSearch(api.getState());
			/** False when the user changed the text while the call ran: the newer request brings the list. */
			const stillAsked = () => selectDevicesSearch(api.getState()) === search;
			try {
				const devices = await fetchDevicesApi(search);
				if (stillAsked()) api.dispatch(fetchDevicesSuccess(devices));
			} catch (error) {
				const failure = thrownFailure('devices/fetchDevices', error);
				if (stillAsked()) api.dispatch(fetchDevicesFailure({ failure }));
				// the user changed the text: the screen waits for the newer request, and the monitoring listener still sees this failure
				else api.dispatch(fetchDevicesOutdatedFailure({ failure }));
			}
		},
	},

	// ── AN OPTIMISTIC EDIT: the reducer wrote the new name already. A failure puts the old device back. ──
	{
		actionCreator: renameDevice,
		effect: async (action, api) => {
			if (!renameDevice.match(action)) return;
			const { id, name } = action.payload;
			const kept = keepBefore(api, (state) => selectDevice(state, id));
			try {
				const result = await renameDeviceApi(id, name);
				if (!result.ok) {
					// an answer of the server: the monitoring listener decides if it is expected
					const failure = { kind: FAILURE_KINDS.failure, where: 'devices/renameDevice', reason: result.reason };
					api.dispatch(renameDeviceFailure({ id, failure, restore: kept.toRestore() }));
					return;
				}
				api.dispatch(renameDeviceSuccess({ device: result.device }));
			} catch (error) {
				api.dispatch(renameDeviceFailure({ id, failure: thrownFailure('devices/renameDevice', error), restore: kept.toRestore() }));
			}
		},
	},

	// ── A FILTERED LIST: each action that can change the list that the screen shows comes here. ──
	{
		matcher: isAnyOf(fetchDevicesSuccess, addDeviceSuccess, deviceRemoved, modelFilterChanged),
		effect: (_action, api) => {
			const state = api.getState();
			const filteredItems = filterDevices(selectDeviceIds(state), state.devices.byId, selectModelFilter(state));
			api.dispatch(devicesFiltered({ filteredItems }));
		},
	},

	// ── A SECOND REQUEST: the branch adds one device at a time. This entry decides if the request goes. ──
	{
		actionCreator: addDeviceRequested,
		effect: (action, api) => {
			if (!addDeviceRequested.match(action)) return;
			// expected: a second tap while the first add is in flight
			if (selectAddStatus(api.getState()) === LOADING_STATES.loading) return;
			api.dispatch(addDevice(action.payload));
		},
	},
	{
		actionCreator: addDevice,
		effect: async (action, api) => {
			if (!addDevice.match(action)) return;
			try {
				const device = await addDeviceApi(action.payload.name, action.payload.model);
				const ids = selectDeviceIds(api.getState());
				// A list that arrived while the call ran can hold the new device already.
				const items = ids.includes(device.id) ? ids : [...ids, device.id];
				api.dispatch(addDeviceSuccess({ device, items }));
			} catch (error) {
				api.dispatch(addDeviceFailure({ failure: thrownFailure('devices/addDevice', error) }));
			}
		},
	},

	// ── A LISTENER NAVIGATES: after the add, the app shows the page of the new device. The router comes from the store. ──
	{
		actionCreator: addDeviceSuccess,
		effect: async (action, api) => {
			if (!addDeviceSuccess.match(action)) return;
			await api.extra.router.navigate(`/devices/${action.payload.device.id}`);
		},
	},

	// ── A LIVE FEED: the feed is open while the user is on the list page. Each event comes into the store as an action. ──
	{
		actionCreator: setLocation,
		effect: (action, api) => {
			if (!setLocation.match(action)) return;
			if (!matchPath('/devices', action.payload.location.pathname)) {
				unwatchDevices();
				return;
			}
			watchDevices(
				(event) => api.dispatch(deviceEventReceived({ event })),
				(error) => api.dispatch(watchDevicesFailure({ failure: thrownFailure('devices/watchDevices', error) })),
			);
		},
	},
	// This entry decides if the event is new, and sends one action for what the event says.
	{
		actionCreator: deviceEventReceived,
		effect: (action, api) => {
			if (!deviceEventReceived.match(action)) return;
			const { sequence, kind, deviceId, at } = action.payload.event;
			// expected: the feed sends an event again after it connects again
			if (sequence <= selectLastSequence(api.getState())) return;
			api.dispatch(deviceEventAccepted({ id: String(sequence), event: action.payload.event }));
			if (kind === DEVICE_EVENT.seen) api.dispatch(deviceSeen({ id: deviceId, at }));
			if (kind === DEVICE_EVENT.removed) {
				const items = selectDeviceIds(api.getState()).filter((id) => id !== deviceId);
				api.dispatch(deviceRemoved({ id: deviceId, items }));
			}
		},
	},
];
