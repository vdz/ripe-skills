import { afterEach, describe, expect, it, vi } from 'vitest';
import { startInstall } from '../startInstall';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('startInstall', () => {
	it('returns the id of the install that the server holds', async () => {
		serverAnswers(answer({ installId: 'i1' }, 202));
		await expect(startInstall()).resolves.toBe('i1');
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(startInstall()).rejects.toThrow('startInstall: http 500');
	});

	it('throws when the answer has no `installId`', async () => {
		serverAnswers(answer({}));
		await expect(startInstall()).rejects.toThrow('no `installId`');
	});
});
