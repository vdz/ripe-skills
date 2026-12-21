import { describe, expect, it, vi } from 'vitest';
import { latestRun } from '@/store/waits';

describe('latestRun', () => {
	it('stops the earlier runs of the entry first, then waits the given time', async () => {
		const order: string[] = [];
		const api = {
			cancelActiveListeners: vi.fn(() => {
				order.push('cancel');
			}),
			delay: vi.fn(async (_ms: number) => {
				order.push('delay');
			}),
		};
		await latestRun(api, 300);
		expect(order).toEqual(['cancel', 'delay']);
		expect(api.delay).toHaveBeenCalledWith(300);
	});
});
