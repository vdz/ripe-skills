// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CaptureResult } from '@/components/CaptureResult';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';
import { flowDone } from '@/store/flows/flows.actions';
import type { FlowInstance } from '@/store/flows/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the run is as `patch` says. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, patch: Partial<FlowInstance>): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, patch) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

const running = (currentStep: string, data: Data = {}): Partial<FlowInstance> => ({ status: 'active', currentStep, entity: 'd1', data });

describe('CaptureResult', () => {
	it.each(['idle', 'active', 'cancelled'] as const)('shows nothing while the flow is %s', (status) => {
		show(<CaptureResult />, { ...running('confirm', { photo: { photoId: 'p1' } }), status });

		expect(screen.queryByTestId('capture-result')).not.toBeInTheDocument();
	});

	it('shows the saved photo once the flow is completed, and the store brings it in', () => {
		const harness = show(<CaptureResult />, running('confirm', { photo: { photoId: 'p1' } }));

		act(() => {
			harness.store.dispatch(flowDone({ flowId }));
		});

		expect(screen.getByTestId('capture-result-message')).toHaveTextContent('The photo is saved. Its id is p1.');
	});
});
