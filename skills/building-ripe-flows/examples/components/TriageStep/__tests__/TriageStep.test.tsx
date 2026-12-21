// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { TriageStep } from '@/components/TriageStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import type { RootState } from '@/store';
import { triageSubmitRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the troubleshoot run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, step: string, data: Data = {}, extra: Partial<RootState> = {}): TestHarness {
	const preloaded = flowsWith(flowId, { status: 'active', currentStep: step, data });
	const harness = makeTestHarness([], { preloadedState: { ...preloaded, ...extra } });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('TriageStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<TriageStep />, 'battery');

		expect(screen.queryByTestId('triage-step')).not.toBeInTheDocument();
	});

	it('shows the question, then one button for each symptom', () => {
		show(<TriageStep />, 'triage');

		const parts = Array.from(screen.getByTestId('triage-step').children, (element) => element.getAttribute('data-testid'));
		expect(parts).toEqual([
			'triage-step-message',
			'triage-step-battery',
			'triage-step-connectivity',
			'triage-step-storage',
			'triage-step-unsure',
		]);
	});

	it('a tap dispatches the one named request with the symptom', () => {
		const harness = show(<TriageStep />, 'triage');

		fireEvent.click(screen.getByTestId('triage-step-storage'));

		expect(harness.dispatched).toEqual([triageSubmitRequested({ symptom: 'storage' })]);
	});

	it('marks the symptom of the last run, and no other', () => {
		show(<TriageStep />, 'triage', {}, { troubleshoot: { lastSymptom: 'connectivity' } });

		expect(screen.getByTestId('triage-step-connectivity')).toHaveAttribute('data-last', 'true');
		expect(screen.getByTestId('triage-step-battery')).toHaveAttribute('data-last', 'false');
	});

	it('marks nothing before the first run', () => {
		show(<TriageStep />, 'triage');

		expect(screen.getByTestId('triage-step-battery')).toHaveAttribute('data-last', 'false');
	});
});
