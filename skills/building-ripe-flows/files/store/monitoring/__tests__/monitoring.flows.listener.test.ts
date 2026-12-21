import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { flowSetCurrent, flowStart, setStepData } from '@/store/flows/flows.actions';
import { setMonitoringContext } from '@/shared/api/monitoring';
import { listener } from '../monitoring.flows.listener';

vi.mock('@/shared/api/monitoring', () => ({ setMonitoringContext: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

const flowId = 'demo';

/** The listener over a store that has one flow with two steps, which the test declares. */
function withFlow(): TestHarness {
	const preloadedState = flowsWith(flowId, { steps: ['first', 'second'], status: 'idle', currentStep: null, data: {}, entity: null });
	return makeTestHarness(listener, { preloadedState });
}

describe('the monitoring context of a flow', () => {
	it('a start sets the flow and its first step', async () => {
		const { store } = withFlow();

		store.dispatch(flowStart({ flowId }));
		await settle();

		expect(setMonitoringContext).toHaveBeenCalledTimes(1);
		expect(setMonitoringContext).toHaveBeenCalledWith({ flow: flowId, step: 'first' });
	});

	it('a move sets the flow and the step that the run is on', async () => {
		const { store } = withFlow();
		store.dispatch(flowStart({ flowId }));
		await settle();
		vi.clearAllMocks();

		store.dispatch(flowSetCurrent({ flowId, step: 'second' }));
		await settle();

		expect(setMonitoringContext).toHaveBeenCalledTimes(1);
		expect(setMonitoringContext).toHaveBeenCalledWith({ flow: flowId, step: 'second' });
	});

	it('an action that does not move the run sets nothing', async () => {
		const { store } = withFlow();
		store.dispatch(flowStart({ flowId }));
		await settle();
		vi.clearAllMocks();

		store.dispatch(setStepData({ flowId, step: 'first', patch: { seen: true } }));
		await settle();

		expect(setMonitoringContext).not.toHaveBeenCalled();
	});
});
