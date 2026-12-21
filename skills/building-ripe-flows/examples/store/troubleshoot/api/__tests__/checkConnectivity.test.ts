import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkConnectivity } from '../checkConnectivity';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('checkConnectivity', () => {
	it('returns the answer of the server; "not online" is an answer', async () => {
		serverAnswers(answer({ online: false }));
		await expect(checkConnectivity()).resolves.toBe(false);
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(checkConnectivity()).rejects.toThrow('checkConnectivity: http 500');
	});

	it('throws when the answer has no `online`', async () => {
		serverAnswers(answer({}));
		await expect(checkConnectivity()).rejects.toThrow('no `online`');
	});

	it('throws when no answer arrives', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
		await expect(checkConnectivity()).rejects.toThrow('Failed to fetch');
	});
});
