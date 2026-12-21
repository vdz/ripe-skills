import { afterEach, describe, expect, it, vi } from 'vitest';
import { grabFrame } from '@/lib/modules/camera';
import { takePhoto } from '../takePhoto';

vi.mock('@/lib/modules/camera', () => ({ grabFrame: vi.fn() }));

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serverAnswers = (response: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('takePhoto', () => {
	it('stores the frame and returns the id of the photo', async () => {
		vi.mocked(grabFrame).mockResolvedValue(new Blob(['frame']));
		serverAnswers(answer({ id: 'p1' }, 201));
		await expect(takePhoto('d1')).resolves.toBe('p1');
	});

	it('throws when the preview gives no frame, and sends nothing', async () => {
		vi.mocked(grabFrame).mockResolvedValue(null);
		serverAnswers(answer({ id: 'p1' }, 201));
		await expect(takePhoto('d1')).rejects.toThrow('no frame');
		expect(fetch).not.toHaveBeenCalled();
	});

	it('throws when the server answers with a failure status', async () => {
		vi.mocked(grabFrame).mockResolvedValue(new Blob(['frame']));
		serverAnswers(answer({ message: 'down' }, 500));
		await expect(takePhoto('d1')).rejects.toThrow('takePhoto: http 500');
	});

	it('throws when the answer has no `id`', async () => {
		vi.mocked(grabFrame).mockResolvedValue(new Blob(['frame']));
		serverAnswers(answer({}));
		await expect(takePhoto('d1')).rejects.toThrow('no `id`');
	});
});
