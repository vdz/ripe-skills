import { describe, expect, it } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { RootState } from '@/store';
import { selectConnectivityChecked } from '../troubleshoot.selectors';
import { TROUBLESHOOT_FLOW_ID } from '../types';

/** The state of a run on the connectivity step with `connectivity` as its data. */
function stateWith(connectivity: Record<string, unknown>): RootState {
	const preloadedState = flowsWith(TROUBLESHOOT_FLOW_ID, { status: 'active', currentStep: 'connectivity', data: { connectivity } });
	return makeTestHarness([], { preloadedState }).store.getState();
}

describe('selectConnectivityChecked', () => {
	it.each([true, false])('is true when the check has a result (online: %s)', (online) => {
		expect(selectConnectivityChecked(stateWith({ online }))).toBe(true);
	});

	it('is false while the check runs', () => {
		expect(selectConnectivityChecked(stateWith({}))).toBe(false);
	});

	it('is false when the check failed', () => {
		expect(selectConnectivityChecked(stateWith({ failed: true }))).toBe(false);
	});
});
