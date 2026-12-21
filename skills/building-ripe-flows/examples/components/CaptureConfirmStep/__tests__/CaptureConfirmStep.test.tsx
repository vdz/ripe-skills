// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CaptureConfirmStep } from '@/components/CaptureConfirmStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';
import { flowBack, flowNext } from '@/store/flows/flows.actions';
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

describe('CaptureConfirmStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<CaptureConfirmStep />, running('photo', { photo: { photoId: 'p1' } }));

		expect(screen.queryByTestId('capture-confirm-step')).not.toBeInTheDocument();
	});

	it('shows the id of the photo', () => {
		show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' } }));

		expect(screen.getByTestId('capture-confirm-step-message')).toHaveTextContent('Photo p1 is saved.');
	});

	it('"Retake" dispatches one flowBack', () => {
		const harness = show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' } }));

		fireEvent.click(screen.getByTestId('capture-confirm-step-retake'));

		expect(harness.dispatched).toEqual([flowBack({ flowId })]);
	});

	it('while the server has no answer, the step says so and "Done" is disabled', () => {
		show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' } }));

		expect(screen.getByTestId('capture-confirm-step-checking')).toBeInTheDocument();
		expect(screen.getByTestId('capture-confirm-step-done')).toBeDisabled();
	});

	it('a photo that the server did not accept: the step says so and "Done" stays disabled', () => {
		show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' }, confirm: { accepted: false } }));

		expect(screen.getByTestId('capture-confirm-step-refused')).toBeInTheDocument();
		expect(screen.getByTestId('capture-confirm-step-done')).toBeDisabled();
	});

	it('a check that failed: the step says so', () => {
		show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' }, confirm: { failed: true } }));

		expect(screen.getByTestId('capture-confirm-step-check-failed')).toBeInTheDocument();
		expect(screen.queryByTestId('capture-confirm-step-checking')).not.toBeInTheDocument();
	});

	it('"Done" dispatches one flowNext', () => {
		const harness = show(<CaptureConfirmStep />, running('confirm', { photo: { photoId: 'p1' }, confirm: { accepted: true } }));

		fireEvent.click(screen.getByTestId('capture-confirm-step-done'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});
});
