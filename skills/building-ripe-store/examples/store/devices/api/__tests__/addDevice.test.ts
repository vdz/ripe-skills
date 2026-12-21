import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDevice } from '../addDevice';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('addDevice', () => {
	it('returns the new device in the terms of the app', async () => {
		serverAnswers(answer({ id: 'd9', displayName: 'Watch', modelName: 'W1' }, 201));
		await expect(addDevice('Watch', 'W1')).resolves.toEqual({ id: 'd9', name: 'Watch', model: 'W1' });
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(addDevice('Watch', 'W1')).rejects.toThrow('addDevice: http 500');
	});

	it('throws when the answer is not a device', async () => {
		serverAnswers(answer({ ok: true }));
		await expect(addDevice('Watch', 'W1')).rejects.toThrow('not a device');
	});
});
