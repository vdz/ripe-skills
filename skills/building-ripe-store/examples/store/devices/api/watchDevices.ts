import { openFeed } from '@/lib/modules/deviceFeed';
import { DEVICE_EVENT } from '../types';
import type { DeviceEvent, DeviceEventKind } from '../types';

/** An event as the server sends it. Only this file knows this shape. */
interface DeviceEventEntity {
	seq: number;
	type: DeviceEventKind;
	deviceId: string;
	timestamp: number;
}

/** Opens the live feed of the devices. It calls `onEvent` with each event, in the terms of the app, until `unwatchDevices`.
 *  It calls `onError` for a message that is not an event. Safe to call again: an open feed is used as it is. */
export function watchDevices(onEvent: (event: DeviceEvent) => void, onError: (error: Error) => void): void {
	openFeed('/api/devices/feed', (value) => {
		if (isDeviceEventEntity(value)) onEvent(formatEvent(value));
		else onError(new Error('watchDevices: the message is not an event'));
	});
}

function isDeviceEventEntity(value: unknown): value is DeviceEventEntity {
	return (
		typeof value === 'object' &&
		value !== null &&
		'seq' in value &&
		typeof value.seq === 'number' &&
		'type' in value &&
		Object.values(DEVICE_EVENT).some((kind) => kind === value.type) &&
		'deviceId' in value &&
		typeof value.deviceId === 'string' &&
		'timestamp' in value &&
		typeof value.timestamp === 'number'
	);
}

function formatEvent(entity: DeviceEventEntity): DeviceEvent {
	return { sequence: entity.seq, kind: entity.type, deviceId: entity.deviceId, at: entity.timestamp };
}
