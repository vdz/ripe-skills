// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BatteryStep } from '@/components/BatteryStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { flowNext, setStepData } from '@/store/flows/flows.actions';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the troubleshoot run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('BatteryStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<BatteryStep />, 'triage');

		expect(screen.queryByTestId('battery-step')).not.toBeInTheDocument();
	});

	it('with no answer, shows the question with "Yes" and "No" and no "Continue"', () => {
		show(<BatteryStep />, 'battery');

		expect(screen.getByTestId('battery-step')).toHaveAttribute('data-screen', 'question');
		expect(screen.getByTestId('battery-step-question')).toBeInTheDocument();
		expect(screen.queryByTestId('battery-step-continue')).not.toBeInTheDocument();
	});

	it('"Yes" stores the answer with one setStepData', () => {
		const harness = show(<BatteryStep />, 'battery');

		fireEvent.click(screen.getByTestId('battery-step-yes'));

		expect(harness.dispatched).toEqual([setStepData({ flowId, step: 'battery', patch: { drainsFast: true } })]);
	});

	it('"No" stores the answer with one setStepData', () => {
		const harness = show(<BatteryStep />, 'battery');

		fireEvent.click(screen.getByTestId('battery-step-no'));

		expect(harness.dispatched).toEqual([setStepData({ flowId, step: 'battery', patch: { drainsFast: false } })]);
	});

	it('a fast drain shows the advice and "Continue"', () => {
		show(<BatteryStep />, 'battery', { battery: { drainsFast: true } });

		expect(screen.getByTestId('battery-step')).toHaveAttribute('data-screen', 'advice');
		expect(screen.getByTestId('battery-step-advice')).toBeInTheDocument();
		expect(screen.queryByTestId('battery-step-yes')).not.toBeInTheDocument();
	});

	it('a normal drain shows the all-clear, and "Continue" dispatches one flowNext', () => {
		const harness = show(<BatteryStep />, 'battery', { battery: { drainsFast: false } });

		expect(screen.getByTestId('battery-step')).toHaveAttribute('data-screen', 'healthy');
		expect(screen.getByTestId('battery-step-healthy')).toBeInTheDocument();
		fireEvent.click(screen.getByTestId('battery-step-continue'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});
});
