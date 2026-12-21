// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { UpdateStep } from '@/components/UpdateStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { flowNext } from '@/store/flows/flows.actions';
import { updateInstallRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the troubleshoot run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('UpdateStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<UpdateStep />, 'triage');

		expect(screen.queryByTestId('update-step')).not.toBeInTheDocument();
	});

	it('"Install" dispatches the one named request', () => {
		const harness = show(<UpdateStep />, 'update');

		fireEvent.click(screen.getByTestId('update-step-install'));

		expect(harness.dispatched).toEqual([updateInstallRequested()]);
	});

	it('"Skip" dispatches one flowNext', () => {
		const harness = show(<UpdateStep />, 'update');

		fireEvent.click(screen.getByTestId('update-step-skip'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});

	it('while the install runs, says so and disables both buttons', () => {
		show(<UpdateStep />, 'update', { update: { installing: true } });

		expect(screen.getByTestId('update-step-installing')).toBeInTheDocument();
		expect(screen.getByTestId('update-step-install')).toBeDisabled();
		expect(screen.getByTestId('update-step-skip')).toBeDisabled();
	});

	it('a failed install shows the failure and keeps the buttons enabled', () => {
		show(<UpdateStep />, 'update', { update: { failed: true } });

		expect(screen.getByTestId('update-step-failed')).toBeInTheDocument();
		expect(screen.getByTestId('update-step-install')).toBeEnabled();
		expect(screen.getByTestId('update-step-skip')).toBeEnabled();
	});
});
