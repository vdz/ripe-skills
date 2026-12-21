import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchDevices } from '../fetchDevices';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('fetchDevices', () => {
	it('returns the devices in the shape of the state, in the terms of the app', async () => {
		serverAnswers(answer([{ id: 'd1', displayName: 'Phone', modelName: 'P9' }]));
		await expect(fetchDevices('pho')).resolves.toEqual({ items: ['d1'], byId: { d1: { id: 'd1', name: 'Phone', model: 'P9' } } });
		expect(fetch).toHaveBeenCalledWith('/api/devices?search=pho');
	});

	it('throws when the server answers with a failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(fetchDevices('')).rejects.toThrow('fetchDevices: http 500');
	});

	it('throws when the answer is not a list of devices', async () => {
		serverAnswers(answer([{ id: 'd1' }]));
		await expect(fetchDevices('')).rejects.toThrow('not a list of devices');
	});

	it('throws when there is no answer', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
		await expect(fetchDevices('')).rejects.toThrow('Failed to fetch');
	});
});
