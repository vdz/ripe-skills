import { describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { flowCancel, flowNext } from '@/store/flows/flows.actions';
import { rerun, triageSubmitRequested } from '../troubleshoot.actions';
import { listener } from '../troubleshoot.listener';
import { troubleshootReducer } from '../troubleshoot.reducer';
import { selectLastSymptom, selectSymptom } from '../troubleshoot.selectors';
import { TROUBLESHOOT_FLOW_ID as flowId } from '../types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/checkConnectivity', () => ({ checkConnectivity: vi.fn(() => Promise.resolve(true)) }));
vi.mock('../api/installFinished', () => ({ installFinished: vi.fn() }));
vi.mock('../api/startInstall', () => ({ startInstall: vi.fn() }));

/** The journey's listeners over a run that is on the triage step, with the feature's own state as given. */
function onTriage(troubleshoot = troubleshootReducer(undefined, { type: '@@init' })): TestHarness {
	return makeTestHarness(listener, { preloadedState: { ...flowsWith(flowId, { status: 'active', currentStep: 'triage' }), troubleshoot } });
}

const flow = (harness: TestHarness) => harness.store.getState().flows.byId[flowId];

async function send(harness: TestHarness, action: Parameters<TestHarness['store']['dispatch']>[0]): Promise<void> {
	harness.store.dispatch(action);
	await settle();
}

describe('the feature keeps its own state next to the journey', () => {
	it('starts with no last symptom', () => {
		expect(troubleshootReducer(undefined, { type: '@@init' })).toEqual({ lastSymptom: null });
	});

	it('the action of the triage step stores the answer in the step data, and the reducer of the feature keeps it as the last symptom', async () => {
		const harness = onTriage();

		await send(harness, triageSubmitRequested({ symptom: 'storage' }));

		expect(selectSymptom(harness.store.getState())).toBe('storage');
		expect(selectLastSymptom(harness.store.getState())).toBe('storage');
	});

	it('a new run clears the step data and leaves the state of the feature', async () => {
		const harness = onTriage();
		await send(harness, triageSubmitRequested({ symptom: 'storage' }));

		await send(harness, rerun({}));

		expect(flow(harness)).toMatchObject({ currentStep: 'triage', data: {} });
		expect(selectSymptom(harness.store.getState())).toBeNull();
		expect(selectLastSymptom(harness.store.getState())).toBe('storage');
	});

	it('a cancelled run leaves the state of the feature', async () => {
		const harness = onTriage();
		await send(harness, triageSubmitRequested({ symptom: 'battery' }));

		await send(harness, flowCancel({ flowId }));

		expect(selectLastSymptom(harness.store.getState())).toBe('battery');
	});

	it('the state of the feature does not move the journey: with no answer in the step data, Next is refused', async () => {
		const harness = onTriage({ lastSymptom: 'storage' });

		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe('triage');
	});
});
