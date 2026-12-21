import { afterEach, describe, expect, it, vi } from 'vitest';
import { RENAME_FAILURE } from '../../types';
import { renameDevice } from '../renameDevice';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('renameDevice', () => {
	it('returns the device as the server holds it', async () => {
		serverAnswers(answer({ id: 'd1', displayName: 'Work Phone', modelName: 'P9' }));
		await expect(renameDevice('d1', 'work phone')).resolves.toEqual({ ok: true, device: { id: 'd1', name: 'Work Phone', model: 'P9' } });
	});

	it('returns a result, and does not throw, when another device has the name', async () => {
		serverAnswers(answer({ message: 'name taken' }, 409));
		await expect(renameDevice('d1', 'Tablet')).resolves.toEqual({ ok: false, reason: RENAME_FAILURE.nameTaken });
	});

	it('throws when the server answers with another failure status', async () => {
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(renameDevice('d1', 'x')).rejects.toThrow('renameDevice: http 500');
	});

	it('throws when the answer is not a device', async () => {
		serverAnswers(answer({ ok: true }));
		await expect(renameDevice('d1', 'x')).rejects.toThrow('not a device');
	});
});
