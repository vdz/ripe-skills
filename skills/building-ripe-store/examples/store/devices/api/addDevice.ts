import type { Device } from '../types';
import { formatDevice, isDeviceEntity } from './deviceEntity';

/** Asks the server to add a device. It returns the device as the server holds it.
 *  It throws when the call fails: no answer, a failure status, or an answer that is not a device. */
export async function addDevice(name: string, model: string): Promise<Device> {
	const response = await fetch('/api/devices', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ displayName: name, modelName: model }),
	});
	if (!response.ok) throw new Error(`addDevice: http ${response.status}`);
	const body: unknown = await response.json();
	if (!isDeviceEntity(body)) throw new Error('addDevice: the answer is not a device');
	return formatDevice(body);
}
