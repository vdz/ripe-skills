// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CaptureIntroStep } from '@/components/CaptureIntroStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';
import { flowNext } from '@/store/flows/flows.actions';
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

describe('CaptureIntroStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<CaptureIntroStep />, running('photo'));

		expect(screen.queryByTestId('capture-intro-step')).not.toBeInTheDocument();
	});

	it('"Start" dispatches one flowNext', () => {
		const harness = show(<CaptureIntroStep />, running('intro'));

		fireEvent.click(screen.getByTestId('capture-intro-step-start'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});
});
