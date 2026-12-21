// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { CameraPermissionStep } from '@/components/CameraPermissionStep';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { cameraPermissionRecheckRequested } from '@/store/capture/capture.actions';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';
import { flowNext } from '@/store/flows/flows.actions';

afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The step over a store in which the run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, entity: 'd1', data }) });
	render(
		<Provider store={harness.store}>
			<CameraPermissionStep />
		</Provider>,
	);
	return harness;
}

describe('CameraPermissionStep', () => {
	it('shows nothing while the run is on another step', () => {
		show('intro');

		expect(screen.queryByTestId('camera-permission-step')).not.toBeInTheDocument();
	});

	it('shows that the check is in progress, with no button', () => {
		show('cameraPermission', { cameraPermission: { gate: 'checking' } });

		expect(screen.getByTestId('camera-permission-step-checking')).toBeInTheDocument();
		expect(screen.queryByTestId('camera-permission-step-recheck')).not.toBeInTheDocument();
		expect(screen.queryByTestId('camera-permission-step-continue')).not.toBeInTheDocument();
	});

	it('a blocked gate shows "Check again", and the tap dispatches the one named request', () => {
		const harness = show('cameraPermission', { cameraPermission: { gate: 'blocked' } });

		fireEvent.click(screen.getByTestId('camera-permission-step-recheck'));

		expect(harness.dispatched).toEqual([cameraPermissionRecheckRequested()]);
	});

	it('a satisfied gate the user came back to shows "Continue", and the tap dispatches one flowNext', () => {
		const harness = show('cameraPermission', { cameraPermission: { gate: 'satisfied' } });

		fireEvent.click(screen.getByTestId('camera-permission-step-continue'));

		expect(harness.dispatched).toEqual([flowNext({ flowId })]);
	});
});
