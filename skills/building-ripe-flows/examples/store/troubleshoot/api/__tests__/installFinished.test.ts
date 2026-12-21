import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFinished } from '../installFinished';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('installFinished', () => {
	it('returns the answer of the server; "not installed" is an answer', async () => {
		serverAnswers(answer({ installed: false }));
		await expect(installFinished('i1')).resolves.toBe(false);
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(installFinished('i1')).rejects.toThrow('installFinished: http 500');
	});

	it('throws when the answer has no `installed`', async () => {
		serverAnswers(answer({}));
		await expect(installFinished('i1')).rejects.toThrow('no `installed`');
	});
});
