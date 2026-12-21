import { grabFrame } from '@/lib/modules/camera';

/** Takes the frame the camera preview shows and stores it as a photo of the device. Gives the id of the photo.
 *  It throws when the call fails: no frame, no answer, a failure status, or an answer with no `id`. */
export async function takePhoto(deviceId: string): Promise<string> {
	const frame = await grabFrame();
	if (frame === null) throw new Error('takePhoto: the preview gave no frame');
	const response = await fetch(`/api/devices/${encodeURIComponent(deviceId)}/photos`, { method: 'POST', body: frame });
	if (!response.ok) throw new Error(`takePhoto: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('id' in body) || typeof body.id !== 'string') throw new Error('takePhoto: the answer has no `id`');
	return body.id;
}
