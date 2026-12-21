/** Asks the server to start its check of the photo `photoId`. The server holds the check and gives its id.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `checkId`. */
export async function startPhotoCheck(photoId: string): Promise<string> {
	const response = await fetch(`/api/photos/${encodeURIComponent(photoId)}/checks`, { method: 'POST' });
	if (!response.ok) throw new Error(`startPhotoCheck: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('checkId' in body) || typeof body.checkId !== 'string') throw new Error('startPhotoCheck: the answer has no `checkId`');
	return body.checkId;
}
