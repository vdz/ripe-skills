// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { PhotoStep } from '@/components/PhotoStep';
import { attachPreview } from '@/lib/modules/camera';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { photoTakeRequested, previewRetryRequested } from '@/store/capture/capture.actions';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';
import { flowSetCurrent, setStepData } from '@/store/flows/flows.actions';

vi.mock('@/lib/modules/camera', () => ({ attachPreview: vi.fn() }));

const detach = vi.fn();

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(attachPreview).mockReturnValue(detach);
});
afterEach(cleanup);

type Data = Record<string, Record<string, unknown>>;

/** The step over a store in which the run is on `step` with `data`. No listener runs: a test reads what a tap dispatches. */
function show(step: string, data: Data = {}): TestHarness {
	const harness = makeTestHarness([], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, entity: 'd1', data }) });
	render(
		<Provider store={harness.store}>
			<PhotoStep />
		</Provider>,
	);
	return harness;
}

describe('PhotoStep', () => {
	it('shows nothing while the run is on another step, and attaches nothing', () => {
		show('cameraPermission', { photo: { preview: 'open' } });

		expect(screen.queryByTestId('photo-step')).not.toBeInTheDocument();
		expect(attachPreview).not.toHaveBeenCalled();
	});

	it('while the camera opens, there is no video and "Take photo" is disabled', () => {
		show('photo', { photo: { preview: 'opening' } });

		expect(screen.getByTestId('photo-step-opening')).toBeInTheDocument();
		expect(screen.queryByTestId('photo-step-video')).not.toBeInTheDocument();
		expect(screen.getByTestId('photo-step-take')).toBeDisabled();
		expect(attachPreview).not.toHaveBeenCalled();
	});

	it('the open camera is attached to the video one time', () => {
		show('photo', { photo: { preview: 'open' } });

		expect(attachPreview).toHaveBeenCalledTimes(1);
		expect(attachPreview).toHaveBeenCalledWith(screen.getByTestId('photo-step-video'));
		expect(detach).not.toHaveBeenCalled();
	});

	it('the camera that opens after the step is on the page is attached then', () => {
		const harness = show('photo', { photo: { preview: 'opening' } });

		act(() => {
			harness.store.dispatch(setStepData({ flowId, step: 'photo', patch: { preview: 'open' } }));
		});

		expect(attachPreview).toHaveBeenCalledTimes(1);
	});

	it('the preview is taken off the video when the run leaves the step', () => {
		const harness = show('photo', { photo: { preview: 'open' } });

		act(() => {
			harness.store.dispatch(flowSetCurrent({ flowId, step: 'confirm' }));
		});

		expect(detach).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId('photo-step')).not.toBeInTheDocument();
	});

	it('"Take photo" dispatches the one named request', () => {
		const harness = show('photo', { photo: { preview: 'open' } });

		fireEvent.click(screen.getByTestId('photo-step-take'));

		expect(harness.dispatched).toEqual([photoTakeRequested()]);
	});

	it('while the photo is in flight, the step says so and "Take photo" is disabled', () => {
		show('photo', { photo: { preview: 'open', taking: true } });

		expect(screen.getByTestId('photo-step-taking')).toBeInTheDocument();
		expect(screen.getByTestId('photo-step-take')).toBeDisabled();
	});

	it('a photo that was not saved is shown, and the user can take it again', () => {
		show('photo', { photo: { preview: 'open', failed: true } });

		expect(screen.getByTestId('photo-step-failed')).toBeInTheDocument();
		expect(screen.getByTestId('photo-step-take')).toBeEnabled();
	});

	it('a camera that did not open shows "Try again", and the tap dispatches the one named request', () => {
		const harness = show('photo', { photo: { preview: 'failed' } });

		fireEvent.click(screen.getByTestId('photo-step-retry'));

		expect(harness.dispatched).toEqual([previewRetryRequested()]);
		expect(screen.getByTestId('photo-step-take')).toBeDisabled();
	});
});
