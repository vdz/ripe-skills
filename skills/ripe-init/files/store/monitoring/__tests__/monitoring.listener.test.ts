import { describe, expect, it, vi } from 'vitest';
import { loc, makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { setLocation } from '@/store/router/router.actions';
import { setMonitoringContext } from '@/shared/api/monitoring';
import { listener } from '../monitoring.listener';

vi.mock('@/shared/api/monitoring', () => ({ setMonitoringContext: vi.fn() }));

describe('the monitoring context', () => {
	it('each location sets the route of the later reports', async () => {
		const { store } = makeTestHarness(listener);

		store.dispatch(setLocation({ location: loc('/products') }));
		await settle();

		expect(setMonitoringContext).toHaveBeenCalledWith({ route: '/products' });
	});
});
