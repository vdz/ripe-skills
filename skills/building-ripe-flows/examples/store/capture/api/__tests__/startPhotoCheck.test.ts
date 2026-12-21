import { afterEach, describe, expect, it, vi } from 'vitest';
import { startPhotoCheck } from '../startPhotoCheck';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('startPhotoCheck', () => {
	it('asks the server to check the photo, and returns the id of the check', async () => {
		serverAnswers(answer({ checkId: 'c1' }));
		await expect(startPhotoCheck('p 1')).resolves.toBe('c1');
		expect(fetch).toHaveBeenCalledWith('/api/photos/p%201/checks', { method: 'POST' });
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(startPhotoCheck('p1')).rejects.toThrow('startPhotoCheck: http 500');
	});

	it('throws when the answer has no `checkId`', async () => {
		serverAnswers(answer({}));
		await expect(startPhotoCheck('p1')).rejects.toThrow('no `checkId`');
	});
});
