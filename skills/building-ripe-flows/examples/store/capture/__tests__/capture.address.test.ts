import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeJourneyHarness } from '@/store/__tests__/journeyHarness';
import type { JourneyHarness, JourneyHarnessOptions } from '@/store/__tests__/journeyHarness';
import { flowCancel, flowGoto, flowNext, flowSetCurrent, setStepData } from '@/store/flows/flows.actions';
import { listener as address } from '../capture.address.listener';
import { listener as brain } from '../capture.listener';
import { CAPTURE_FLOW_ID as flowId } from '../types';
import { probeCameraPermission } from '../api/probeCameraPermission';
import { requestCameraPermission } from '../api/requestCameraPermission';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/probeCameraPermission', () => ({ probeCameraPermission: vi.fn() }));
vi.mock('../api/requestCameraPermission', () => ({ requestCameraPermission: vi.fn() }));
vi.mock('../api/openCamera', () => ({ openCamera: vi.fn(() => Promise.resolve()) }));
vi.mock('../api/closeCamera', () => ({ closeCamera: vi.fn() }));
vi.mock('../api/takePhoto', () => ({ takePhoto: vi.fn() }));
vi.mock('../api/watchCameraPermission', () => ({ watchCameraPermission: vi.fn(() => Promise.resolve()) }));
vi.mock('../api/unwatchCameraPermission', () => ({ unwatchCameraPermission: vi.fn() }));

// the camera is refused in these tests: the gate holds, so each test moves the run by hand
beforeEach(() => {
	vi.mocked(probeCameraPermission).mockResolvedValue(false);
	vi.mocked(requestCameraPermission).mockResolvedValue(false);
});

const setup = (options: JourneyHarnessOptions = {}): JourneyHarness => makeJourneyHarness([...brain, ...address], options);
const flow = (harness: JourneyHarness) => harness.store.getState().flows.byId[flowId];

/** A run about device `d1` that is already on `step`. */
const running = (step: string) => flowsWith(flowId, { status: 'active', currentStep: step, entity: 'd1', data: { intro: { read: true } } });

describe('a journey about one entity', () => {
	it('the root starts a run about the device the address names', async () => {
		const harness = setup();

		await harness.go('/devices/d1/capture');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'intro', entity: 'd1' });
		expect(harness.router.state.location).toMatchObject({ pathname: '/devices/d1/capture/intro', state: { trail: [], behind: true } });
	});

	it('every address of the run carries the device id', async () => {
		const harness = setup();
		await harness.go('/devices/d1/capture');

		await harness.send(flowNext({ flowId }));

		expect(harness.at()).toBe('/devices/d1/capture/cameraPermission');
	});

	it('the root of the same device returns to the run in progress and does not restart it', async () => {
		const harness = setup({ preloadedState: running('photo') });

		await harness.go('/devices/d1/capture');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'photo', entity: 'd1', data: { intro: { read: true } } });
		expect(harness.at()).toBe('/devices/d1/capture/photo');
	});

	it('an address of another device starts a new run about that device, at the first step', async () => {
		const harness = setup({ preloadedState: running('photo') });

		await harness.go('/devices/d2/capture/photo');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'intro', entity: 'd2', data: {} });
		expect(harness.at()).toBe('/devices/d2/capture/intro');
	});

	it('a step address of the same device reaches an earlier step and no later step', async () => {
		const harness = setup({ preloadedState: running('photo'), entries: ['/home', '/devices/d1/capture/photo'] });
		await harness.load();

		await harness.go('/devices/d1/capture/intro');
		expect(flow(harness).currentStep).toBe('intro');
		await harness.go('/devices/d1/capture/confirm');

		expect(flow(harness)).toMatchObject({ currentStep: 'intro', entity: 'd1' });
		expect(harness.at()).toBe('/devices/d1/capture/intro');
	});

	it('done ends on the result address of the device, and one Back leaves the journey', async () => {
		const harness = setup();
		await harness.go('/devices/d1/capture');
		for (const step of ['cameraPermission', 'photo', 'confirm']) await harness.send(flowSetCurrent({ flowId, step }));
		await harness.send(setStepData({ flowId, step: 'confirm', patch: { accepted: true } })); // the server accepted the photo

		await harness.send(flowNext({ flowId }));

		expect(flow(harness)).toMatchObject({ status: 'completed', entity: 'd1' });
		expect(harness.at()).toBe('/devices/d1/capture/result');
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('cancel goes back to the page the journey was opened from', async () => {
		const harness = setup();
		await harness.go('/devices/d1/capture');
		await harness.send(flowNext({ flowId }));

		await harness.send(flowCancel({ flowId }));

		expect(harness.at()).toBe('/devices');
	});

	it('refresh: the first address after a load asks for nothing, because the restore entered the step; the address stays', async () => {
		const entries = [
			'/devices',
			{ pathname: '/devices/d1/capture/intro', state: { trail: [], behind: true } },
			{ pathname: '/devices/d1/capture/cameraPermission', state: { trail: ['intro'], behind: true } },
		];
		const harness = setup({ preloadedState: running('cameraPermission'), entries });

		await harness.load();

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(0);
		expect(flow(harness)).toMatchObject({ currentStep: 'cameraPermission', entity: 'd1' });
		expect(harness.at()).toBe('/devices/d1/capture/cameraPermission');
	});

	it('after a run ends, the root of the same device starts a fresh run', async () => {
		const harness = setup({ preloadedState: flowsWith(flowId, { status: 'cancelled', currentStep: 'photo', entity: 'd1' }) });

		await harness.go('/devices/d1/capture');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'intro', entity: 'd1' });
	});
});
