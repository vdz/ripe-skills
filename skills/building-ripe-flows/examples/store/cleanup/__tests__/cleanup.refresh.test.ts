import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { appStarted } from '@/store/app/app.actions';
import { flowGoto } from '@/store/flows/flows.actions';
import { listener as flows } from '@/store/flows/flows.listener';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { cleanStorage } from '../api/cleanStorage';
import { listener as brain } from '../cleanup.listener';
import { CLEANUP_FLOW_ID as flowId } from '../types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/cleanStorage', () => ({ cleanStorage: vi.fn() }));

const flow = (harness: TestHarness) => harness.store.getState().flows.byId[flowId];

/** The app after a refresh: a new store restores a saved run that was on `step`, and starts, as `main.tsx` does. */
async function refresh(step: string): Promise<TestHarness> {
	const saved = flowsWith(flowId, { status: 'active', currentStep: step, data: { select: { targets: ['cache'] } } });
	const harness = makeTestHarness([...flows, ...brain]);
	harness.store.dispatch(stateRestore({ state: saved, savedAt: 1000 }));
	harness.store.dispatch(appStarted());
	await settle();
	return harness;
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(cleanStorage).mockResolvedValue(3);
});

describe('a refresh of a journey with no address', () => {
	it('a refresh during the cleanup enters the step again one time: the work starts again and the run goes on', async () => {
		const harness = await refresh('cleaning');

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(1);
		expect(cleanStorage).toHaveBeenCalledTimes(1);
		expect(cleanStorage).toHaveBeenCalledWith(['cache']);
		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'summary', data: { cleaning: { freedGB: 3 } } });
	});

	it('a refresh on a step with no work on entry starts nothing: the run waits for the tap', async () => {
		const harness = await refresh('select');

		expect(cleanStorage).not.toHaveBeenCalled();
		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'select' });
	});

	it('a goto to an earlier step is refused: files that are deleted stay deleted', async () => {
		vi.mocked(cleanStorage).mockReturnValue(new Promise(() => undefined)); // the cleanup is in flight
		const harness = await refresh('cleaning');

		harness.store.dispatch(flowGoto({ flowId, step: 'select' }));
		await settle();

		expect(flow(harness).currentStep).toBe('cleaning');
	});
});
