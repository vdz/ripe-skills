/** Asks the server for the install `installId`. Resolves when that install has finished: `false` is an answer, the install did not succeed.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `installed`. The server can still hold the install then. */
export async function installFinished(installId: string): Promise<boolean> {
	const response = await fetch(`/api/update/${encodeURIComponent(installId)}`);
	if (!response.ok) throw new Error(`installFinished: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('installed' in body) || typeof body.installed !== 'boolean') throw new Error('installFinished: the answer has no `installed`');
	return body.installed;
}
