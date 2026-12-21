// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CleanupSelectStep } from '@/components/CleanupSelectStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { selectTargetToggleRequested } from '@/store/cleanup/cleanup.actions';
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

describe('CleanupSelectStep', () => {
	it('shows nothing while the child run is on another step', () => {
		showChild(<CleanupSelectStep />, 'cleaning');

		expect(screen.queryByTestId('cleanup-select-step')).not.toBeInTheDocument();
	});

	it('shows one button for each target, marking the chosen ones', () => {
		showChild(<CleanupSelectStep />, 'select', { select: { targets: ['logs'] } });

		expect(screen.getByTestId('cleanup-select-step-cache')).toHaveAttribute('data-selected', 'false');
		expect(screen.getByTestId('cleanup-select-step-downloads')).toHaveAttribute('data-selected', 'false');
		expect(screen.getByTestId('cleanup-select-step-logs')).toHaveAttribute('data-selected', 'true');
	});

	it('a tap on a target dispatches the one named request', () => {
		const harness = showChild(<CleanupSelectStep />, 'select');

		fireEvent.click(screen.getByTestId('cleanup-select-step-downloads'));

		expect(harness.dispatched).toEqual([selectTargetToggleRequested({ target: 'downloads' })]);
	});

	it('"Clean" is disabled with nothing chosen', () => {
		showChild(<CleanupSelectStep />, 'select');

		expect(screen.getByTestId('cleanup-select-step-clean')).toBeDisabled();
	});

	it('"Clean" with a target chosen dispatches one flowNext', () => {
		const harness = showChild(<CleanupSelectStep />, 'select', { select: { targets: ['cache'] } });

		fireEvent.click(screen.getByTestId('cleanup-select-step-clean'));

		expect(harness.dispatched).toEqual([flowNext({ flowId: CLEANUP_FLOW_ID })]);
	});
});
