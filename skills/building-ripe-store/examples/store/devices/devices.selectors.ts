import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/store';
import { LOADING_STATES } from '@/store/types';
import { DEVICES_SCREEN } from './types';
import type { Device, DevicesScreen, RenameFailure } from './types';

export const selectDevicesStatus = (state: RootState) => state.devices.status;
export const selectDeviceIds = (state: RootState) => state.devices.items;
export const selectDevice = (state: RootState, id: string): Device | null => state.devices.byId[id] ?? null;
export const selectSelectedDeviceId = (state: RootState) => state.devices.selectedId;
export const selectDevicesSearch = (state: RootState) => state.devices.search;
export const selectSearchWaitMs = (state: RootState) => state.devices.searchWaitMs;
export const selectRenameFailure = (state: RootState) => state.devices.renameFailure;
export const selectFilteredDeviceIds = (state: RootState) => state.devices.filteredItems;
export const selectModelFilter = (state: RootState) => state.devices.modelFilter;
export const selectAddStatus = (state: RootState) => state.devices.addStatus;
export const selectLastSequence = (state: RootState) => state.devices.lastSequence;

/** The ids of the events of the feed that the branch holds, oldest first. */
export const selectEventIds = (state: RootState) => state.devices.eventItems;

/** True while the server saw the device not long ago. The time comes from the clock of the app, so the value changes with no new event. */
export const selectIsOnline = (state: RootState, id: string): boolean => {
	const seenAt = state.devices.lastSeenById[id];
	return seenAt !== undefined && state.clock.now - seenAt < state.devices.onlineForMs;
};

const selectDevicesById = (state: RootState) => state.devices.byId;

/** The models of the devices of the list, each one time, in the order of the alphabet: the options of the filter.
 *  It walks the list and makes a new array, so it is a `createSelector`. */
export const selectModels = createSelector([selectDeviceIds, selectDevicesById], (items, byId) =>
	[...new Set(items.map((id) => byId[id].model))].sort(),
);

/** The device that the address names, or null: no device is named, or the list does not have it (yet). */
export const selectSelectedDevice = (state: RootState): Device | null => {
	const id = selectSelectedDeviceId(state);
	return id === null ? null : selectDevice(state, id);
};

/** Why the last rename of the device that the address names did not go through, or null. */
export const selectSelectedRenameFailure = (state: RootState): RenameFailure | null => {
	const failure = selectRenameFailure(state);
	return failure !== null && failure.id === selectSelectedDeviceId(state) ? failure.reason : null;
};

/** The screen of the list page. The component maps the name to JSX and decides nothing.
 *  A typed search keeps the page with its field, so the user can change the text while the answer comes. */
export const selectDevicesScreen = (state: RootState): DevicesScreen => {
	const { status, items, search, filteredItems } = state.devices;
	if (status === LOADING_STATES.error) return DEVICES_SCREEN.failed;
	if (items.length === 0 && search === '') return status === LOADING_STATES.loaded ? DEVICES_SCREEN.empty : DEVICES_SCREEN.loading;
	return filteredItems.length === 0 ? DEVICES_SCREEN.noMatch : DEVICES_SCREEN.list;
};

/** How clearly the list shows that the server saw the device: '1' just after the server saw it, down to '0' at the end of `onlineForMs`.
 *  It is text, because the style reads it as the value of a local property. */
export const selectSeenOpacity = (state: RootState, id: string): string => {
	const seenAt = state.devices.lastSeenById[id];
	if (seenAt === undefined) return '0';
	return String(Math.max(0, 1 - (state.clock.now - seenAt) / state.devices.onlineForMs));
};
