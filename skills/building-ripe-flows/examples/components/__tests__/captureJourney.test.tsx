// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { Capture } from '@/components/Capture';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { closeCamera } from '@/store/capture/api/closeCamera';
import { openCamera } from '@/store/capture/api/openCamera';
import { photoCheckFinished } from '@/store/capture/api/photoCheckFinished';
import { probeCameraPermission } from '@/store/capture/api/probeCameraPermission';
import { requestCameraPermission } from '@/store/capture/api/requestCameraPermission';
import { startPhotoCheck } from '@/store/capture/api/startPhotoCheck';
import { takePhoto } from '@/store/capture/api/takePhoto';
import { listener } from '@/store/capture/capture.listener';
import { CAPTURE_FLOW_ID as flowId } from '@/store/capture/types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('@/lib/modules/camera', () => ({ attachPreview: vi.fn(() => vi.fn()) }));
vi.mock('@/store/capture/api/probeCameraPermission', () => ({ probeCameraPermission: vi.fn() }));
vi.mock('@/store/capture/api/requestCameraPermission', () => ({ requestCameraPermission: vi.fn() }));
vi.mock('@/store/capture/api/openCamera', () => ({ openCamera: vi.fn() }));
vi.mock('@/store/capture/api/closeCamera', () => ({ closeCamera: vi.fn() }));
vi.mock('@/store/capture/api/takePhoto', () => ({ takePhoto: vi.fn() }));
vi.mock('@/store/capture/api/startPhotoCheck', () => ({ startPhotoCheck: vi.fn() }));
vi.mock('@/store/capture/api/photoCheckFinished', () => ({ photoCheckFinished: vi.fn() }));
vi.mock('@/store/capture/api/watchCameraPermission', () => ({ watchCameraPermission: vi.fn(() => Promise.resolve()) }));
vi.mock('@/store/capture/api/unwatchCameraPermission', () => ({ unwatchCameraPermission: vi.fn() }));

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(probeCameraPermission).mockResolvedValue(true);
	vi.mocked(requestCameraPermission).mockResolvedValue(true);
	vi.mocked(openCamera).mockResolvedValue(undefined);
	vi.mocked(takePhoto).mockResolvedValue('p1');
	vi.mocked(startPhotoCheck).mockResolvedValue('c1');
	vi.mocked(photoCheckFinished).mockResolvedValue(true);
});
afterEach(cleanup);

describe('Capture', () => {
	it('walks the journey from the first step to the result', async () => {
		const harness = makeTestHarness(listener, { preloadedState: flowsWith(flowId, { status: 'active', currentStep: 'intro', entity: 'd1', data: {} }) });
		render(
			<Provider store={harness.store}>
				<Capture />
			</Provider>,
		);
		expect(screen.getByTestId('capture-intro-step')).toBeInTheDocument();
		expect(screen.queryByTestId('capture-result')).not.toBeInTheDocument();

		await act(async () => {
			fireEvent.click(screen.getByTestId('capture-intro-step-start'));
			await settle();
		});
		expect(screen.getByTestId('photo-step-video')).toBeInTheDocument();
		expect(screen.queryByTestId('capture-intro-step')).not.toBeInTheDocument();

		await act(async () => {
			fireEvent.click(screen.getByTestId('photo-step-take'));
			await settle();
		});
		expect(takePhoto).toHaveBeenCalledWith('d1');
		expect(screen.getByTestId('capture-confirm-step-message')).toHaveTextContent('Photo p1 is saved.');
		expect(closeCamera).toHaveBeenCalled();

		await act(async () => {
			fireEvent.click(screen.getByTestId('capture-confirm-step-done'));
			await settle();
		});
		expect(screen.getByTestId('capture-result-message')).toHaveTextContent('The photo is saved. Its id is p1.');
		expect(screen.queryByTestId('capture-confirm-step')).not.toBeInTheDocument();
		expect(screen.queryByTestId('photo-step')).not.toBeInTheDocument();
		expect(screen.queryByTestId('progress-header')).not.toBeInTheDocument();
	});
});
