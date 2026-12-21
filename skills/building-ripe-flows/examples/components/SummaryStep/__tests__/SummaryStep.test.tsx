// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { SummaryStep } from '@/components/SummaryStep';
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

describe('SummaryStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<SummaryStep />, 'triage');

		expect(screen.queryByTestId('summary-step')).not.toBeInTheDocument();
	});

	it('a run that checked nothing shows "not checked" for each result', () => {
		show(<SummaryStep />, 'summary');

		expect(screen.getByTestId('summary-step-symptom')).toHaveTextContent('Symptom: not chosen');
		expect(screen.getByTestId('summary-step-battery')).toHaveTextContent('Battery: not checked');
		expect(screen.getByTestId('summary-step-connectivity')).toHaveTextContent('Connection: not checked');
		expect(screen.getByTestId('summary-step-storage')).toHaveTextContent('Storage: not checked');
		expect(screen.getByTestId('summary-step-update')).toHaveTextContent('Update: not installed');
	});

	it('shows each result the run holds', () => {
		show(<SummaryStep />, 'summary', {
			triage: { symptom: 'unsure' },
			battery: { drainsFast: true },
			connectivity: { online: false },
			storage: { freedGB: 3 },
			update: { installed: true },
		});

		expect(screen.getByTestId('summary-step-symptom')).toHaveTextContent('Symptom: I am not sure');
		expect(screen.getByTestId('summary-step-battery')).toHaveTextContent('Battery: drains fast');
		expect(screen.getByTestId('summary-step-connectivity')).toHaveTextContent('Connection: offline');
		expect(screen.getByTestId('summary-step-storage')).toHaveTextContent('Storage: freed 3 GB');
		expect(screen.getByTestId('summary-step-update')).toHaveTextContent('Update: installed');
	});

	it('shows the other values of the two-way results', () => {
		show(<SummaryStep />, 'summary', { battery: { drainsFast: false }, connectivity: { online: true } });

		expect(screen.getByTestId('summary-step-battery')).toHaveTextContent('Battery: normal');
		expect(screen.getByTestId('summary-step-connectivity')).toHaveTextContent('Connection: online');
	});

	it('"Run again" dispatches one rerun of the whole journey', () => {
		const harness = show(<SummaryStep />, 'summary');

		fireEvent.click(screen.getByTestId('summary-step-rerun'));

		expect(harness.dispatched).toEqual([rerun({})]);
	});

	it('"Done" dispatches one flowNext', () => {
		const harness = show(<SummaryStep />, 'summary');

		fireEvent.click(screen.getByTestId('summary-step-done'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});
});
