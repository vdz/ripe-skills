/** The open camera, or null while it is closed. */
let stream: MediaStream | null = null;
/** The open that is in flight, so a second call waits for the same camera. */
let opening: Promise<void> | null = null;
/** False after a close: a camera that opens late is closed at once. */
let wanted = false;

/** Opens the camera. Safe to call again: an open camera, or an open in flight, is used as it is.
 *  It throws when the browser gives no camera. */
export function openCamera(): Promise<void> {
	wanted = true;
	if (stream !== null) return Promise.resolve();
	opening ??= navigator.mediaDevices
		.getUserMedia({ video: true })
		.then((opened) => {
			if (wanted) stream = opened;
			else stopTracks(opened);
		})
		.finally(() => {
			opening = null;
		});
	return opening;
}

/** Closes the camera. Safe to call when it is closed. */
export function closeCamera(): void {
	wanted = false;
	if (stream !== null) stopTracks(stream);
	stream = null;
}

/** Shows the open camera on `video`, and returns the function that takes it off. It opens nothing. */
export function attachPreview(video: HTMLVideoElement): () => void {
	video.srcObject = stream;
	return () => {
		video.srcObject = null;
	};
}

/** A photo from the open camera, or null while the camera is closed. */
export async function grabFrame(): Promise<Blob | null> {
	const track = stream?.getVideoTracks()[0];
	if (track === undefined) return null;
	return new ImageCapture(track).takePhoto();
}

// ── HELPERS ─────────────────────────────────────────────────────

function stopTracks(opened: MediaStream): void {
	opened.getTracks().forEach((track) => track.stop());
}
