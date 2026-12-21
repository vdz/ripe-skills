import { describe, expect, it } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { selectTargetToggleRequested } from '../cleanup.actions';
import { listener } from '../cleanup.listener';
import { selectCleanupTargets } from '../cleanup.selectors';
import { CLEANUP_FLOW_ID as flowId } from '../types';

type Data = Record<string, Record<string, unknown>>;

/** The cleanup listener over a run that is on `step` with `data`. */
function on(step: string, data: Data = {}): TestHarness {
	return makeTestHarness(listener, { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
}

async function toggle(harness: TestHarness, target: string): Promise<void> {
	harness.store.dispatch(selectTargetToggleRequested({ target }));
	await settle();
}

describe('the target toggle request', () => {
	it('a target that is not chosen becomes chosen', async () => {
		const harness = on('select', { select: { targets: ['cache'] } });

		await toggle(harness, 'logs');

		expect(selectCleanupTargets(harness.store.getState())).toEqual(['cache', 'logs']);
	});

	it('a target that is chosen becomes not chosen', async () => {
		const harness = on('select', { select: { targets: ['cache', 'logs'] } });

		await toggle(harness, 'cache');

		expect(selectCleanupTargets(harness.store.getState())).toEqual(['logs']);
	});

	it('the first tap on a run with no data stores the target', async () => {
		const harness = on('select');

		await toggle(harness, 'downloads');

		expect(selectCleanupTargets(harness.store.getState())).toEqual(['downloads']);
	});

	it('is ignored when the run is not on the select step', async () => {
		const harness = on('cleaning', { select: { targets: ['cache'] } });

		await toggle(harness, 'logs');

		expect(selectCleanupTargets(harness.store.getState())).toEqual(['cache']);
	});
});
