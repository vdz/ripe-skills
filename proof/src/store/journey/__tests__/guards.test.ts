import { describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeJourneyHarness } from '@/store/__tests__/journeyHarness';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { leftEntry } from '@/lib/modules/router/leftEntry';
import { flowDone, flowNext, flowStart } from '@/store/flows/flows.actions';
import type { FlowInstance } from '@/store/flows/types';
import { arrivedOn, isChildDone, isMine, mayReturnTo, onStep } from '../guards';

const flow: FlowInstance = { status: 'active', steps: ['one', 'two', 'three'], currentStep: 'two', data: {}, entity: null };

describe('the guards', () => {
	it('isMine: a flow action for this flow, and nothing else', () => {
		expect(isMine('cleanup', flowNext({ flowId: 'cleanup' }))).toBe(true);
		expect(isMine('cleanup', flowNext({ flowId: 'capture' }))).toBe(false);
		expect(isMine('cleanup', { type: 'other/action', payload: { flowId: 'cleanup' } })).toBe(false);
	});

	it('onStep: the flow is active and on the step, and this run of the listener was not replaced', () => {
		const run = (status: FlowInstance['status'], aborted = false) => {
			const { store } = makeTestHarness([], { preloadedState: flowsWith('cleanup', { status, currentStep: 'cleaning' }) });
			const controller = new AbortController();
			if (aborted) controller.abort();
			return { getState: store.getState, signal: controller.signal };
		};

		expect(onStep(run('active'), 'cleanup', 'cleaning')).toBe(true);
		expect(onStep(run('active'), 'cleanup', 'select')).toBe(false);
		expect(onStep(run('cancelled'), 'cleanup', 'cleaning')).toBe(false);
		expect(onStep(run('active'), 'missing', 'cleaning')).toBe(false);
		expect(onStep(run('active', true), 'cleanup', 'cleaning')).toBe(false);
	});

	it('arrivedOn: a flow action of this flow left it on the step; the older run of the same entry is stopped', () => {
		const run = (currentStep: string) => {
			const { store } = makeTestHarness([], { preloadedState: flowsWith('cleanup', { status: 'active', currentStep }) });
			return { getState: store.getState, signal: new AbortController().signal, cancelActiveListeners: vi.fn() };
		};

		const arrived = run('cleaning');
		expect(arrivedOn(arrived, 'cleanup', 'cleaning', flowStart({ flowId: 'cleanup' }))).toBe(true);
		expect(arrived.cancelActiveListeners).toHaveBeenCalledTimes(1);

		const other = run('cleaning');
		expect(arrivedOn(other, 'cleanup', 'cleaning', flowStart({ flowId: 'capture' }))).toBe(false);
		expect(other.cancelActiveListeners).not.toHaveBeenCalled();

		const elsewhere = run('select');
		expect(arrivedOn(elsewhere, 'cleanup', 'cleaning', flowStart({ flowId: 'cleanup' }))).toBe(false);
		expect(elsewhere.cancelActiveListeners).not.toHaveBeenCalled();
	});

	it('isChildDone: the flowDone of that child', () => {
		expect(isChildDone(flowDone({ flowId: 'cleanup' }), 'cleanup')).toBe(true);
		expect(isChildDone(flowDone({ flowId: 'capture' }), 'cleanup')).toBe(false);
		expect(isChildDone(flowStart({ flowId: 'cleanup' }), 'cleanup')).toBe(false);
	});

	it.each([
		['one', true],
		['two', true],
		['three', false],
		['missing', false],
	])('mayReturnTo: from the second of three steps, %s is %s', (step, allowed) => {
		expect(mayReturnTo(flow, step)).toBe(allowed);
	});
});

describe('leftEntry', () => {
	it('resolves at once when the router is already on another entry', async () => {
		const harness = makeJourneyHarness([]);

		await expect(leftEntry(harness.router, 'another-key')).resolves.toBeUndefined();
	});

	it('resolves when the router leaves the entry, also when the go-back lands a task later', async () => {
		const harness = makeJourneyHarness([], { history: 'browser' });
		let left = false;
		void leftEntry(harness.router, harness.key()).then(() => {
			left = true;
		});

		await harness.router.navigate(-1);
		await Promise.resolve();
		expect(left).toBe(false);
		await new Promise((resolve) => setTimeout(resolve, 0));
		await Promise.resolve();

		expect(left).toBe(true);
		expect(harness.at()).toBe('/home');
	});
});
