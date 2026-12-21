import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { thrownFailure } from '@/store/failure';
import { flowBack, flowNext, flowStart, setStepData } from '@/store/flows/flows.actions';
import { flowsReducer } from '@/store/flows/flows.reducer';
import { cleanStorage } from '../api/cleanStorage';
import { cleanStorageFailure } from '../cleanup.actions';
import { listener } from '../cleanup.listener';
import { selectCleanupFailed, selectCleanupFreedGB, selectCleanupTargets } from '../cleanup.selectors';
import { CLEANUP_FLOW_ID as flowId, STEP } from '../types';

vi.mock('../api/cleanStorage', () => ({ cleanStorage: vi.fn() }));

const flow = (harness: TestHarness) => harness.store.getState().flows.byId[flowId];

async function send(harness: TestHarness, action: Parameters<TestHarness['store']['dispatch']>[0]): Promise<void> {
	harness.store.dispatch(action);
	await settle();
}

/** A started run in which the user chose `targets`. */
async function chosen(targets: string[]): Promise<TestHarness> {
	const harness = makeTestHarness(listener);
	harness.store.dispatch(flowStart({ flowId }));
	harness.store.dispatch(setStepData({ flowId, step: 'select', patch: { targets } }));
	await settle();
	return harness;
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(cleanStorage).mockResolvedValue(3);
});

describe('a linear journey', () => {
	it('the STEP map names the declared steps, in the declared order', () => {
		expect(Object.values(STEP)).toEqual(flowsReducer(undefined, { type: '@@init' }).byId[flowId].steps);
	});

	it('with nothing chosen, flowNext does not move', async () => {
		const harness = await chosen([]);

		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe('select');
		expect(cleanStorage).not.toHaveBeenCalled();
	});

	it('the cleaning step does the work on arrival, stores the result and moves on; the last step ends the flow', async () => {
		const harness = await chosen(['cache', 'downloads']);

		await send(harness, flowNext({ flowId }));
		expect(cleanStorage).toHaveBeenCalledWith(['cache', 'downloads']);
		expect(flow(harness).currentStep).toBe('summary');
		expect(selectCleanupFreedGB(harness.store.getState())).toBe(3);
		await send(harness, flowNext({ flowId }));

		expect(flow(harness).status).toBe('completed');
	});

	it('a cleanup that fails dispatches its failure and is stored as failed, and Back returns to the choice', async () => {
		vi.mocked(cleanStorage).mockRejectedValue(new Error('http 500'));
		const harness = await chosen(['cache']);

		await send(harness, flowNext({ flowId }));
		expect(harness.dispatched).toContainEqual(cleanStorageFailure({ failure: thrownFailure('cleanup/cleanStorage', new Error('http 500')) }));
		expect(selectCleanupFailed(harness.store.getState())).toBe(true);
		expect(flow(harness).currentStep).toBe('cleaning');
		await send(harness, flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('select');
	});

	it('Back from the summary changes nothing: the files are deleted', async () => {
		const harness = makeTestHarness(listener, { preloadedState: flowsWith(flowId, { status: 'active', currentStep: 'summary' }) });

		await send(harness, flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('summary');
	});

	it('the targets selector keeps only strings and returns the same array until the data changes', async () => {
		const harness = await chosen(['cache']);
		harness.store.dispatch(setStepData({ flowId, step: 'select', patch: { targets: ['cache', 7, null] } }));
		const targets = selectCleanupTargets(harness.store.getState());

		expect(targets).toEqual(['cache']);
		expect(selectCleanupTargets(harness.store.getState())).toBe(targets);
	});
});
