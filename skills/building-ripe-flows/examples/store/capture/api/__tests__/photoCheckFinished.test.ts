import { afterEach, describe, expect, it, vi } from 'vitest';
import { photoCheckFinished } from '../photoCheckFinished';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('photoCheckFinished', () => {
	it('returns the answer of the server; "not accepted" is an answer', async () => {
		serverAnswers(answer({ accepted: false }));
		await expect(photoCheckFinished('c1')).resolves.toBe(false);
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(photoCheckFinished('c1')).rejects.toThrow('photoCheckFinished: http 500');
	});

	it('throws when the answer has no `accepted`', async () => {
		serverAnswers(answer({}));
		await expect(photoCheckFinished('c1')).rejects.toThrow('no `accepted`');
	});
});
