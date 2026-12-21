// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { StorageStep } from '@/components/StorageStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { CLEANUP_FLOW_ID } from '@/store/cleanup/types';
import { flowNext, flowStart } from '@/store/flows/flows.actions';
import { storageCleanupRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The given component over a store in which the troubleshoot run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(ui: React.ReactElement, step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
	render(<Provider store={harness.store}>{ui}</Provider>);
	return harness;
}

describe('StorageStep', () => {
	it('shows nothing while the run is on another step', () => {
		show(<StorageStep />, 'triage');

		expect(screen.queryByTestId('storage-step')).not.toBeInTheDocument();
	});

	it('"Clean up" dispatches the one named request', () => {
		const harness = show(<StorageStep />, 'storage');

		fireEvent.click(screen.getByTestId('storage-step-cleanup'));

		expect(harness.dispatched).toEqual([storageCleanupRequested()]);
	});

	it('"Continue" dispatches one flowNext', () => {
		const harness = show(<StorageStep />, 'storage');

		fireEvent.click(screen.getByTestId('storage-step-continue'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});

	it('shows the freed space only when the step holds it', () => {
		show(<StorageStep />, 'storage', { storage: { freedGB: 3 } });

		expect(screen.getByTestId('storage-step-freed')).toHaveTextContent('Freed 3 GB.');
	});

	it('shows no freed space before a cleanup', () => {
		show(<StorageStep />, 'storage');

		expect(screen.queryByTestId('storage-step-freed')).not.toBeInTheDocument();
	});

	it('shows no cleanup step, and keeps both buttons enabled, while the child flow is idle', () => {
		show(<StorageStep />, 'storage');

		expect(screen.queryByTestId('cleanup-select-step')).not.toBeInTheDocument();
		expect(screen.getByTestId('storage-step-cleanup')).toBeEnabled();
		expect(screen.getByTestId('storage-step-continue')).toBeEnabled();
	});

	it('while the child flow is active, shows its step and disables both buttons', () => {
		const harness = show(<StorageStep />, 'storage');

		act(() => {
			harness.store.dispatch(flowStart({ flowId: CLEANUP_FLOW_ID }));
		});

		expect(screen.getByTestId('cleanup-select-step')).toBeInTheDocument();
		expect(screen.getByTestId('storage-step-cleanup')).toBeDisabled();
		expect(screen.getByTestId('storage-step-continue')).toBeDisabled();
	});
});
