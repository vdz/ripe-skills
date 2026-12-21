/** Asks the server to delete the chosen kinds of files from the device. Resolves when the cleanup has finished, with the space that it freed in GB.
 *  It throws when the call fails: no answer, a failure status, or an answer with no `freedGB`. */
export async function cleanStorage(targets: string[]): Promise<number> {
	const response = await fetch('/api/storage/clean', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ targets }),
	});
	if (!response.ok) throw new Error(`cleanStorage: http ${response.status}`);
	const body: unknown = await response.json();
	if (typeof body !== 'object' || body === null || !('freedGB' in body) || typeof body.freedGB !== 'number') throw new Error('cleanStorage: the answer has no `freedGB`');
	return body.freedGB;
}
