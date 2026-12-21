import type { Device } from '../types';

/** A device as the server sends it. Only the files of this folder know this shape. */
export interface DeviceEntity {
	id: string;
	displayName: string;
	modelName: string;
}

export function isDeviceEntity(value: unknown): value is DeviceEntity {
	return (
		typeof value === 'object' &&
		value !== null &&
		'id' in value &&
		typeof value.id === 'string' &&
		'displayName' in value &&
		typeof value.displayName === 'string' &&
		'modelName' in value &&
		typeof value.modelName === 'string'
	);
}

/** The device of the server in the terms of the app. When the server renames a field, only this function changes. */
export function formatDevice(entity: DeviceEntity): Device {
	return { id: entity.id, name: entity.displayName, model: entity.modelName };
}
