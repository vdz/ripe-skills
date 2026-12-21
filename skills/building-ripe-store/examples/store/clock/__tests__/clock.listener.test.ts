import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { appStarted } from '@/store/app/app.actions';
import { clockTicked } from '../clock.actions';
import { listener } from '../clock.listener';
import { selectNow } from '../clock.selectors';

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(100_000);
});

afterEach(() => {
	vi.useRealTimers();
});

describe('the clock', () => {
	it('stores the time when the app starts, before the first tick', () => {
		const harness = makeTestHarness(listener);
		harness.store.dispatch(appStarted());
		expect(selectNow(harness.store.getState())).toBe(100_000);
	});

	it('stores the new time at each tick', async () => {
		const harness = makeTestHarness(listener);
		harness.store.dispatch(appStarted());
		await vi.advanceTimersByTimeAsync(3000);
		expect(selectNow(harness.store.getState())).toBe(103_000);
		expect(harness.dispatched.filter((action) => action.type === clockTicked.type)).toHaveLength(4);
	});

	it('does not tick before the app starts', async () => {
		const harness = makeTestHarness(listener);
		await vi.advanceTimersByTimeAsync(3000);
		expect(selectNow(harness.store.getState())).toBe(0);
	});
});
