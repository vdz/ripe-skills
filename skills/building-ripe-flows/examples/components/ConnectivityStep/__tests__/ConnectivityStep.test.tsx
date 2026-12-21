// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { ConnectivityStep } from '@/components/ConnectivityStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { flowNext } from '@/store/flows/flows.actions';
import { rerun } from '@/store/troubleshoot/troubleshoot.actions';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the troubleshoot run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('ConnectivityStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<ConnectivityStep />, 'triage');

		expect(screen.queryByTestId('connectivity-step')).not.toBeInTheDocument();
	});

	it('while the check runs, says so and shows no button', () => {
		show(<ConnectivityStep />, 'connectivity', { connectivity: { failed: false } });

		expect(screen.getByTestId('connectivity-step')).toHaveAttribute('data-screen', 'checking');
		expect(screen.getByTestId('connectivity-step-checking')).toBeInTheDocument();
		expect(screen.queryByTestId('connectivity-step-continue')).not.toBeInTheDocument();
		expect(screen.queryByTestId('connectivity-step-retry')).not.toBeInTheDocument();
	});

	it.each([
		['online', true],
		['offline', false],
	])('an %s result shows its message, and "Continue" dispatches one flowNext', (name, online) => {
		const harness = show(<ConnectivityStep />, 'connectivity', { connectivity: { online } });

		expect(screen.getByTestId('connectivity-step')).toHaveAttribute('data-screen', name);
		expect(screen.getByTestId(`connectivity-step-${name}`)).toBeInTheDocument();
		expect(screen.queryByTestId('connectivity-step-checking')).not.toBeInTheDocument();
		fireEvent.click(screen.getByTestId('connectivity-step-continue'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});

	it('a check that failed shows "Try again", and the tap dispatches one rerun of the step', () => {
		const harness = show(<ConnectivityStep />, 'connectivity', { connectivity: { failed: true } });

		expect(screen.getByTestId('connectivity-step')).toHaveAttribute('data-screen', 'failed');
		expect(screen.getByTestId('connectivity-step-failed')).toBeInTheDocument();
		expect(screen.queryByTestId('connectivity-step-checking')).not.toBeInTheDocument();
		expect(screen.queryByTestId('connectivity-step-continue')).not.toBeInTheDocument();
		fireEvent.click(screen.getByTestId('connectivity-step-retry'));

		expect(harness.dispatched).toEqual([rerun({ step: 'connectivity' })]);
	});
});
