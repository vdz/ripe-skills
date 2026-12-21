/** Asks the server for the check `checkId`. Resolves when that check has finished: `false` is an answer, the server did not accept the photo.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `accepted`. The server can still hold the check then. */
export async function photoCheckFinished(checkId: string): Promise<boolean> {
	const response = await fetch(`/api/photo-checks/${encodeURIComponent(checkId)}`);
	if (!response.ok) throw new Error(`photoCheckFinished: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('accepted' in body) || typeof body.accepted !== 'boolean') throw new Error('photoCheckFinished: the answer has no `accepted`');
	return body.accepted;
}
