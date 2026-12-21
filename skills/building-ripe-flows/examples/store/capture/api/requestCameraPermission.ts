/** Asks the user for the camera: the browser shows its prompt. The stream that proves the answer is closed at once.
 *  It gives the answer of the user. It throws when the question itself fails: there is no camera, or the camera is in use. */
export async function requestCameraPermission(): Promise<boolean> {
	try {
		const stream = await navigator.mediaDevices.getUserMedia({ video: true });
		stream.getTracks().forEach((track) => track.stop());
		return true;
	} catch (error) {
		// the user said no, or the browser did for them: an answer, not a failure
		if (error instanceof DOMException && error.name === 'NotAllowedError') return false;
		throw error;
	}
}
