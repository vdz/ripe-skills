import { describe, expect, it } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { RootState } from '@/store';
import { selectCleanupOptions } from '../cleanup.selectors';
import { CLEANUP_FLOW_ID } from '../types';

/** The state of a run on the select step with `select` as its data. */
function stateWith(select: Record<string, unknown>): RootState {
	const preloadedState = flowsWith(CLEANUP_FLOW_ID, { status: 'active', currentStep: 'select', data: { select } });
	return makeTestHarness([], { preloadedState }).store.getState();
}

describe('selectCleanupOptions', () => {
	it('has each target in the declared order, with no target selected before a choice', () => {
		expect(selectCleanupOptions(stateWith({}))).toEqual([
			{ target: 'cache', selected: false },
			{ target: 'downloads', selected: false },
			{ target: 'logs', selected: false },
		]);
	});

	it('marks the targets that the user chose, and no other', () => {
		expect(selectCleanupOptions(stateWith({ targets: ['logs', 'cache'] }))).toEqual([
			{ target: 'cache', selected: true },
			{ target: 'downloads', selected: false },
			{ target: 'logs', selected: true },
		]);
	});

	it('gives the same array while the choice does not change', () => {
		const state = stateWith({ targets: ['logs'] });

		expect(selectCleanupOptions(state)).toBe(selectCleanupOptions(state));
	});
});
