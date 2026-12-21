/** Asks the server to start the install of the latest software on the device. The server holds the install and gives its id.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `installId`. */
export async function startInstall(): Promise<string> {
	const response = await fetch('/api/update', { method: 'POST' });
	if (!response.ok) throw new Error(`startInstall: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('installId' in body) || typeof body.installId !== 'string') throw new Error('startInstall: the answer has no `installId`');
	return body.installId;
}
