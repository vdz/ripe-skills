import { createAction } from '@reduxjs/toolkit';
import type {
	AddDevicePayload,
	AddDeviceSuccessPayload,
	DeviceEventAcceptedPayload,
	DeviceEventReceivedPayload,
	DeviceRemovedPayload,
	DeviceSeenPayload,
	DeviceSelectedPayload,
	DevicesFilteredPayload,
	DevicesState,
	FetchDevicesSuccessPayload,
	ModelFilterChangedPayload,
	RenameDeviceFailurePayload,
	RenameDevicePayload,
	RenameDeviceSuccessPayload,
	SearchChangedPayload,
} from './types';

// The state of the branch that an earlier visit saved. The listener dispatches it for `stateRestore`.
export const devicesInit = createAction<DevicesState>('devices/devicesInit');

export const searchChanged = createAction<SearchChangedPayload>('devices/searchChanged');

export const fetchDevices = createAction('devices/fetchDevices');
export const fetchDevicesSuccess = createAction<FetchDevicesSuccessPayload>('devices/fetchDevicesSuccess');
export const fetchDevicesFailure = createAction('devices/fetchDevicesFailure');

/** The address names a device, or it names none any more. The listener dispatches each of them from `setLocation`. */
export const deviceSelected = createAction<DeviceSelectedPayload>('devices/deviceSelected');
export const deviceSelectionCleared = createAction('devices/deviceSelectionCleared');

export const renameDevice = createAction<RenameDevicePayload>('devices/renameDevice');
export const renameDeviceSuccess = createAction<RenameDeviceSuccessPayload>('devices/renameDeviceSuccess');
export const renameDeviceFailure = createAction<RenameDeviceFailurePayload>('devices/renameDeviceFailure');

export const modelFilterChanged = createAction<ModelFilterChangedPayload>('devices/modelFilterChanged');
export const devicesFiltered = createAction<DevicesFilteredPayload>('devices/devicesFiltered');

/** The tap on Add. The listener decides if the request goes. No reducer handles it. */
export const addDeviceRequested = createAction<AddDevicePayload>('devices/addDeviceRequested');
export const addDevice = createAction<AddDevicePayload>('devices/addDevice');
export const addDeviceSuccess = createAction<AddDeviceSuccessPayload>('devices/addDeviceSuccess');
export const addDeviceFailure = createAction('devices/addDeviceFailure');

/** The live feed sent an event. The listener decides if it is new. No reducer handles it. */
export const deviceEventReceived = createAction<DeviceEventReceivedPayload>('devices/deviceEventReceived');
export const deviceEventAccepted = createAction<DeviceEventAcceptedPayload>('devices/deviceEventAccepted');
export const deviceSeen = createAction<DeviceSeenPayload>('devices/deviceSeen');
export const deviceRemoved = createAction<DeviceRemovedPayload>('devices/deviceRemoved');
