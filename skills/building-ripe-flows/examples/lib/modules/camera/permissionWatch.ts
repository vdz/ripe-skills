let stop: (() => void) | null = null;
let run = 0;

/** Calls `onChange` each time the browser's answer for the camera changes, until `unwatchCameraPermission`.
 *  Safe to call again: the new watch replaces the old one. A browser with no Permissions API gives no watch. */
export async function watchCameraPermission(onChange: () => void): Promise<void> {
	unwatchCameraPermission();
	const mine = run;
	try {
		const status = await navigator.permissions.query({ name: 'camera' });
		if (mine !== run) return; // stopped or replaced while the query was in flight
		status.addEventListener('change', onChange);
		stop = () => status.removeEventListener('change', onChange);
	} catch {
		// nothing to watch: the user checks again with the button
	}
}

/** Stops the watch. Safe to call when there is none. */
export function unwatchCameraPermission(): void {
	run += 1;
	if (stop) stop();
	stop = null;
}
