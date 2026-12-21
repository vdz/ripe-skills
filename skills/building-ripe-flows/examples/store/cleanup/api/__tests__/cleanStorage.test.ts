import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanStorage } from '../cleanStorage';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('cleanStorage', () => {
	it('returns the space that the cleanup freed', async () => {
		serverAnswers(answer({ freedGB: 1.5 }));
		await expect(cleanStorage(['cache'])).resolves.toBe(1.5);
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(cleanStorage(['cache'])).rejects.toThrow('cleanStorage: http 500');
	});

	it('throws when the answer has no `freedGB`', async () => {
		serverAnswers(answer({}));
		await expect(cleanStorage(['cache'])).rejects.toThrow('no `freedGB`');
	});
});
