/** Reads whether the browser lets this page use the camera. It shows the user nothing.
 *  It throws when the browser cannot answer. */
export async function probeCameraPermission(): Promise<boolean> {
	const status = await navigator.permissions.query({ name: 'camera' });
	return status.state === 'granted';
}
