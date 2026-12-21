// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CleaningStep } from '@/components/CleaningStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CLEANUP_FLOW_ID } from '@/store/cleanup/types';
import { flowBack } from '@/store/flows/flows.actions';
import type { FlowInstance } from '@/store/flows/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the cleanup child flow is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function showChild(ui: React.ReactElement, step: string, data: Data = {}): TestHarness {
	const patch: Partial<FlowInstance> = { status: 'active', currentStep: step, data };
	const harness = makeTestHarness([], { preloadedState: flowsWith(CLEANUP_FLOW_ID, patch) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('CleaningStep', () => {
	it('shows nothing while the child run is on another step', () => {
		showChild(<CleaningStep />, 'select');

		expect(screen.queryByTestId('cleaning-step')).not.toBeInTheDocument();
	});

	it('while the cleanup runs, says so and shows no button', () => {
		showChild(<CleaningStep />, 'cleaning', { cleaning: { failed: false } });

		expect(screen.getByTestId('cleaning-step-message')).toBeInTheDocument();
		expect(screen.queryByTestId('cleaning-step-failed')).not.toBeInTheDocument();
		expect(screen.queryByTestId('cleaning-step-back')).not.toBeInTheDocument();
	});

	it('a failed cleanup shows the failure, and "Back" dispatches one flowBack', () => {
		const harness = showChild(<CleaningStep />, 'cleaning', { cleaning: { failed: true } });

		expect(screen.getByTestId('cleaning-step-failed')).toBeInTheDocument();
		fireEvent.click(screen.getByTestId('cleaning-step-back'));

		expect(harness.dispatched).toEqual([flowBack({ flowId: CLEANUP_FLOW_ID })]);
	});
});
