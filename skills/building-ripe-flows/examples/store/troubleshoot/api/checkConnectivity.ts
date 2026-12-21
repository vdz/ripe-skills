/** Asks the server whether it can reach the device. `false` is an answer: the server cannot reach the device.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `online`. */
export async function checkConnectivity(): Promise<boolean> {
	const response = await fetch('/api/connectivity');
	if (!response.ok) throw new Error(`checkConnectivity: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('online' in body) || typeof body.online !== 'boolean') throw new Error('checkConnectivity: the answer has no `online`');
	return body.online;
}
