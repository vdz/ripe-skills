import type { Device, FetchDevicesSuccessPayload } from '../types';
import { formatDevice, isDeviceEntity } from './deviceEntity';
import type { DeviceEntity } from './deviceEntity';

/** Asks the server for the devices whose name holds `search`. An empty text gives each device.
 *  It throws when the call fails: no answer, a failure status, or an answer that is not a list of devices. */
export async function fetchDevices(search: string): Promise<FetchDevicesSuccessPayload> {
	const response = await fetch(`/api/devices?search=${encodeURIComponent(search)}`);
	if (!response.ok) throw new Error(`fetchDevices: http ${response.status}`);
	const body: unknown = await response.json();
	if (!Array.isArray(body) || !body.every(isDeviceEntity)) throw new Error('fetchDevices: the answer is not a list of devices');
	return formatDevices(body);
}

/** The answer in the shape of the state, so the reducer only assigns. */
function formatDevices(entities: DeviceEntity[]): FetchDevicesSuccessPayload {
	const byId: Record<string, Device> = {};
	for (const entity of entities) byId[entity.id] = formatDevice(entity);
	return { items: entities.map((entity) => entity.id), byId };
}
