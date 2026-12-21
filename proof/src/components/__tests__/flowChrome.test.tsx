// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { FlowHost } from '@/components/FlowHost';
import { ProgressHeader } from '@/components/ProgressHeader';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { flowBack, flowCancel } from '@/store/flows/flows.actions';
import type { FlowInstance } from '@/store/flows/types';

afterEach(cleanup);

const flowId = 'capture';

/** The header and the host of the capture flow, over a store in which the flow is as `patch` says. No listener runs. */
function show(patch: Partial<FlowInstance>): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, patch) });
	render(
		<Provider store={harness.store}>
			<ProgressHeader flowId={flowId} />
			<FlowHost flowId={flowId}>
				<p>the steps</p>
			</FlowHost>
		</Provider>,
	);
	return harness;
}

describe('FlowHost', () => {
	it('shows the steps while a run is in progress', () => {
		show({ status: 'active', currentStep: 'photo' });

		expect(screen.getByText('the steps')).toBeInTheDocument();
		expect(screen.getByTestId('flow-host')).toHaveAttribute('data-status', 'active');
	});

	it.each(['idle', 'completed', 'cancelled'] as const)('shows no step when the flow is %s', (status) => {
		show({ status, currentStep: status === 'idle' ? null : 'photo' });

		expect(screen.queryByText('the steps')).not.toBeInTheDocument();
	});
});

describe('ProgressHeader', () => {
	it('shows the position of the run', () => {
		show({ status: 'active', currentStep: 'photo' });

		expect(screen.getByTestId('progress-header-label')).toHaveTextContent('Step 3 of 4');
	});

	it('Back dispatches one flowBack, and Cancel one flowCancel', () => {
		const harness = show({ status: 'active', currentStep: 'photo' });

		fireEvent.click(screen.getByTestId('progress-header-back'));
		fireEvent.click(screen.getByTestId('progress-header-cancel'));

		expect(harness.dispatched.filter(flowBack.match)).toEqual([flowBack({ flowId })]);
		expect(harness.dispatched.filter(flowCancel.match)).toEqual([flowCancel({ flowId })]);
	});

	it('Back is disabled on the first step', () => {
		show({ status: 'active', currentStep: 'intro' });

		expect(screen.getByTestId('progress-header-back')).toBeDisabled();
	});

	it.each(['idle', 'completed', 'cancelled'] as const)('shows nothing when the flow is %s', (status) => {
		show({ status, currentStep: status === 'idle' ? null : 'photo' });

		expect(screen.queryByTestId('progress-header')).not.toBeInTheDocument();
	});
});
