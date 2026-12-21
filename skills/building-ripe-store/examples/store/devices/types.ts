import { THROWN } from '@/store/failure';
import type { FailurePayload } from '@/store/failure';
import type { LoadingState } from '@/store/types';

/** A device of the user, in the terms of the app. */
export interface Device {
	id: string;
	name: string;
	model: string;
}

/** Why a rename did not go through. */
export const RENAME_FAILURE = {
	/** The server answered: another device has this name. */
	nameTaken: 'nameTaken',
	/** The call failed: the reason of a caught exception. */
	failed: THROWN,
} as const;

export type RenameFailure = (typeof RENAME_FAILURE)[keyof typeof RENAME_FAILURE];

/** The screens of the list page. */
export const DEVICES_SCREEN = {
	/** The first list is on its way. */
	loading: 'loading',
	/** The list did not come. */
	failed: 'failed',
	/** The user has no device. */
	empty: 'empty',
	/** No device of the list matches the search or the filter. */
	noMatch: 'noMatch',
	/** The list. */
	list: 'list',
} as const;

export type DevicesScreen = (typeof DEVICES_SCREEN)[keyof typeof DEVICES_SCREEN];

/** The kinds of event that the live feed sends. */
export const DEVICE_EVENT = {
	/** The server saw the device: it is online. */
	seen: 'seen',
	/** The device left the account. */
	removed: 'removed',
} as const;

export type DeviceEventKind = (typeof DEVICE_EVENT)[keyof typeof DEVICE_EVENT];

/** One event of the live feed, in the terms of the app. */
export interface DeviceEvent {
	/** The number of the event. Each event has a larger number than the one before it. */
	sequence: number;
	kind: DeviceEventKind;
	deviceId: string;
	/** When the server made the event, in ms. */
	at: number;
}

export interface DevicesState {
	/** Where the list stands. */
	status: LoadingState;
	/** The ids of the devices, in the order of the server. */
	items: string[];
	/** Each device by its id. */
	byId: Record<string, Device>;
	/** The id of the device that the address names, or null. The listener stores it from the address. */
	selectedId: string | null;
	/** The ids that the list shows: the devices of the chosen model. The listener computes it. */
	filteredItems: string[];
	/** The model that the user chose in the filter, or null for each model. */
	modelFilter: string | null;
	/** The text of the search field. The list is the answer of the server for this text. */
	search: string;
	/** How long the search waits after the last typed character, in ms. */
	searchWaitMs: number;
	/** The last rename that did not go through, or null. A new rename clears it. */
	renameFailure: { id: string; reason: RenameFailure } | null;
	/** Where the add of a device stands. The branch adds one device at a time. */
	addStatus: LoadingState;
	/** The number of the last event of the feed that the branch applied. */
	lastSequence: number;
	/** The ids of the events of the feed that the branch holds, oldest first. The reducer keeps `eventsMax` of them at most. */
	eventItems: string[];
	/** Each event that the branch holds, by its id. */
	eventById: Record<string, DeviceEvent>;
	/** How many events of the feed the branch holds. */
	eventsMax: number;
	/** When the server saw each device last, in ms, by device id. The feed brings it. */
	lastSeenById: Record<string, number>;
	/** How long after the server saw a device the list shows it as online, in ms. */
	onlineForMs: number;
}

export interface DeviceSelectedPayload {
	/** The id of the device, as the address gives it. */
	id: string;
}

export interface DeviceEventReceivedPayload {
	event: DeviceEvent;
}

export interface DeviceEventAcceptedPayload {
	/** The id of the event in the log: its number, as text. */
	id: string;
	event: DeviceEvent;
}

export interface DeviceSeenPayload {
	id: string;
	/** When the server saw the device, in ms. */
	at: number;
}

export interface DeviceRemovedPayload {
	id: string;
	/** The ids of the list with the device not in it. */
	items: string[];
}

export interface ModelFilterChangedPayload {
	/** The chosen model, or null for each model. */
	model: string | null;
}

export interface DevicesFilteredPayload {
	filteredItems: string[];
}

export interface AddDevicePayload {
	/** The name that the user typed. */
	name: string;
	model: string;
}

export interface AddDeviceSuccessPayload {
	/** The new device as the server holds it. */
	device: Device;
	/** The ids of the list with the new device in it. */
	items: string[];
}

export interface SearchChangedPayload {
	/** The whole text of the search field. */
	text: string;
}

export interface FetchDevicesSuccessPayload {
	items: string[];
	byId: Record<string, Device>;
}

export interface RenameDevicePayload {
	id: string;
	/** The new name. */
	name: string;
}

export interface RenameDeviceSuccessPayload {
	/** The device as the server holds it now. */
	device: Device;
}

/** The failure carries the reason that the screen shows: `nameTaken`, or `thrown` for a call that failed. */
export interface RenameDeviceFailurePayload extends FailurePayload<RenameFailure> {
	id: string;
	/** The device as it was before the rename, to put back. Null when there is nothing to put back. */
	restore: Device | null;
}

