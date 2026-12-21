import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeJourneyHarness } from '@/store/__tests__/journeyHarness';
import type { JourneyHarness, JourneyHarnessOptions } from '@/store/__tests__/journeyHarness';
import { flowCancel, flowNext, flowSetCurrent, setStepData } from '@/store/flows/flows.actions';
import { appStarted } from '@/store/app/app.actions';
import { listener as flows } from '@/store/flows/flows.listener';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { photoCheckFinished } from '../api/photoCheckFinished';
import { probeCameraPermission } from '../api/probeCameraPermission';
import { requestCameraPermission } from '../api/requestCameraPermission';
import { startPhotoCheck } from '../api/startPhotoCheck';
import { listener as address } from '../capture.address.listener';
import { listener as brain } from '../capture.listener';
import { CAPTURE_FLOW_ID as flowId } from '../types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/probeCameraPermission', () => ({ probeCameraPermission: vi.fn() }));
vi.mock('../api/requestCameraPermission', () => ({ requestCameraPermission: vi.fn() }));
vi.mock('../api/openCamera', () => ({ openCamera: vi.fn(() => Promise.resolve()) }));
vi.mock('../api/closeCamera', () => ({ closeCamera: vi.fn() }));
vi.mock('../api/takePhoto', () => ({ takePhoto: vi.fn() }));
vi.mock('../api/startPhotoCheck', () => ({ startPhotoCheck: vi.fn() }));
vi.mock('../api/photoCheckFinished', () => ({ photoCheckFinished: vi.fn() }));
vi.mock('../api/watchCameraPermission', () => ({ watchCameraPermission: vi.fn(() => Promise.resolve()) }));
vi.mock('../api/unwatchCameraPermission', () => ({ unwatchCameraPermission: vi.fn() }));

const setup = (options: JourneyHarnessOptions = {}): JourneyHarness => makeJourneyHarness([...flows, ...brain, ...address], options);
const flow = (harness: JourneyHarness) => harness.store.getState().flows.byId[flowId];

/** The app after a refresh: a new store restores the state that the store before it had, and starts, as `main.tsx` does.
 *  Then the app reports the address that the tab shows. */
async function refresh(before: JourneyHarness, pathname: string): Promise<JourneyHarness> {
	const harness = setup({ entries: ['/devices', pathname] });
	harness.store.dispatch(stateRestore({ state: before.store.getState(), savedAt: 1000 }));
	harness.store.dispatch(appStarted());
	await harness.load();
	return harness;
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(probeCameraPermission).mockResolvedValue(false);
	vi.mocked(requestCameraPermission).mockResolvedValue(false);
	vi.mocked(startPhotoCheck).mockResolvedValue('c1');
	vi.mocked(photoCheckFinished).mockResolvedValue(true);
});

describe('a refresh', () => {
	it('the run comes back on its step, and the step is entered one time: the gate probes again and does not ask again', async () => {
		const before = setup();
		await before.go('/devices/d1/capture');
		await before.send(flowNext({ flowId })); // the gate asks, the user says no
		expect(requestCameraPermission).toHaveBeenCalledTimes(1);
		vi.clearAllMocks();

		const after = await refresh(before, '/devices/d1/capture/cameraPermission');

		expect(flow(after)).toMatchObject({ status: 'active', currentStep: 'cameraPermission', entity: 'd1' });
		expect(flow(after).data.cameraPermission).toEqual({ gate: 'blocked', requested: true });
		expect(probeCameraPermission).toHaveBeenCalledTimes(1);
		expect(requestCameraPermission).not.toHaveBeenCalled();
		expect(after.at()).toBe('/devices/d1/capture/cameraPermission');
	});

	it('a refresh on the result page shows the completed run and starts nothing', async () => {
		const before = setup();
		await before.go('/devices/d1/capture');
		for (const step of ['cameraPermission', 'photo', 'confirm']) await before.send(flowSetCurrent({ flowId, step }));
		await before.send(setStepData({ flowId, step: 'confirm', patch: { accepted: true } })); // the server accepted the photo
		await before.send(flowNext({ flowId }));

		const after = await refresh(before, '/devices/d1/capture/result');

		expect(flow(after)).toMatchObject({ status: 'completed', entity: 'd1' });
		expect(after.at()).toBe('/devices/d1/capture/result');
	});

	it('a refresh during the check of the photo joins the same check and starts no second one', async () => {
		vi.mocked(photoCheckFinished).mockReturnValue(new Promise(() => undefined)); // the check is in flight when the page goes
		const before = setup();
		await before.go('/devices/d1/capture');
		for (const step of ['cameraPermission', 'photo']) await before.send(flowSetCurrent({ flowId, step }));
		await before.send(setStepData({ flowId, step: 'photo', patch: { photoId: 'p1' } }));
		await before.send(flowSetCurrent({ flowId, step: 'confirm' }));
		expect(startPhotoCheck).toHaveBeenCalledTimes(1);
		vi.clearAllMocks();
		vi.mocked(photoCheckFinished).mockResolvedValue(true);

		const after = await refresh(before, '/devices/d1/capture/confirm');

		expect(startPhotoCheck).not.toHaveBeenCalled();
		expect(photoCheckFinished).toHaveBeenCalledWith('c1');
		expect(flow(after).data.confirm).toEqual({ checkId: 'c1', checkedPhotoId: 'p1', accepted: true, failed: false });
	});

	it('a refresh after a cancel starts as declared', async () => {
		const before = setup();
		await before.go('/devices/d1/capture');
		await before.send(flowCancel({ flowId }));

		const after = await refresh(before, '/devices');

		expect(flow(after)).toMatchObject({ status: 'idle', currentStep: null, data: {} });
	});

	it('with nothing saved, each flow stays as declared', async () => {
		const harness = setup();
		const declared = harness.store.getState().flows;

		await harness.send(stateRestore({ state: {}, savedAt: null }));

		expect(harness.store.getState().flows).toEqual(declared);
	});
});
