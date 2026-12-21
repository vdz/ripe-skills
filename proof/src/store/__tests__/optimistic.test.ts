import { describe, expect, it } from 'vitest';
import type { RootState } from '@/store';
import { keepBefore } from '@/store/optimistic';
import { makeTestHarness } from './makeTestHarness';

const base = makeTestHarness().store.getState();
/** A state whose devices branch is a new object that holds `search`. */
const withSearch = (search: string): RootState => ({ ...base, devices: { ...base.devices, search } });

describe('keepBefore', () => {
	const select = (state: RootState) => state.devices;
	const before = withSearch('before');
	const written = withSearch('written');

	it('gives the value from before the action while the state holds what the action wrote', () => {
		const kept = keepBefore({ getOriginalState: () => before, getState: () => written }, select);
		expect(kept.toRestore()).toBe(before.devices);
	});

	it('gives null when a later write replaced what the action wrote', () => {
		let current = written;
		const kept = keepBefore({ getOriginalState: () => before, getState: () => current }, select);
		current = withSearch('later');
		expect(kept.toRestore()).toBeNull();
	});
});
