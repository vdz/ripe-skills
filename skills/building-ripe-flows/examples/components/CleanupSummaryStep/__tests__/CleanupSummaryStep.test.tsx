// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CleanupSummaryStep } from '@/components/CleanupSummaryStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CLEANUP_FLOW_ID } from '@/store/cleanup/types';
import { flowNext } from '@/store/flows/flows.actions';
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

describe('CleanupSummaryStep', () => {
	it('shows nothing while the child run is on another step', () => {
		showChild(<CleanupSummaryStep />, 'cleaning', { cleaning: { freedGB: 3 } });

		expect(screen.queryByTestId('cleanup-summary-step')).not.toBeInTheDocument();
	});

	it('shows the freed space, and "Done" dispatches one flowNext', () => {
		const harness = showChild(<CleanupSummaryStep />, 'summary', { cleaning: { freedGB: 3 } });

		expect(screen.getByTestId('cleanup-summary-step-freed')).toHaveTextContent('Freed 3 GB.');
		fireEvent.click(screen.getByTestId('cleanup-summary-step-done'));

		expect(harness.dispatched).toEqual([flowNext({ flowId: CLEANUP_FLOW_ID })]);
	});

	it('shows no freed space when the child run holds none', () => {
		showChild(<CleanupSummaryStep />, 'summary');

		expect(screen.queryByTestId('cleanup-summary-step-freed')).not.toBeInTheDocument();
	});
});
