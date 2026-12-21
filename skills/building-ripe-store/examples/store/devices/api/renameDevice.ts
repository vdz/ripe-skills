import { RENAME_FAILURE } from '../types';
import type { Device } from '../types';
import { formatDevice, isDeviceEntity } from './deviceEntity';

export type RenameDeviceResult = { ok: true; device: Device } | { ok: false; reason: typeof RENAME_FAILURE.nameTaken };

/** Asks the server to give the device a new name.
 *  The server can answer that another device has the name. That is an answer, so it comes back as a result.
 *  It throws when the call fails: no answer, another failure status, or an answer that is not a device. */
export async function renameDevice(id: string, name: string): Promise<RenameDeviceResult> {
	const response = await fetch(`/api/devices/${encodeURIComponent(id)}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ displayName: name }),
	});
	if (response.status === 409) return { ok: false, reason: RENAME_FAILURE.nameTaken };
	if (!response.ok) throw new Error(`renameDevice: http ${response.status}`);
	const body: unknown = await response.json();
	if (!isDeviceEntity(body)) throw new Error('renameDevice: the answer is not a device');
	return { ok: true, device: formatDevice(body) };
}
