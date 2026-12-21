import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { thrownFailure } from '@/store/failure';
import { flowBack, flowCancel, flowGateFailure, flowGoto, flowNext, flowSetCurrent, flowStart } from '@/store/flows/flows.actions';
import { closeCamera } from '../api/closeCamera';
import { openCamera } from '../api/openCamera';
import { photoCheckFinished } from '../api/photoCheckFinished';
import { probeCameraPermission } from '../api/probeCameraPermission';
import { requestCameraPermission } from '../api/requestCameraPermission';
import { startPhotoCheck } from '../api/startPhotoCheck';
import { takePhoto } from '../api/takePhoto';
import { unwatchCameraPermission } from '../api/unwatchCameraPermission';
import { watchCameraPermission } from '../api/watchCameraPermission';
import {
	cameraPermissionChanged,
	cameraPermissionRecheckRequested,
	openCameraFailure,
	photoCheckFailure,
	photoTakeRequested,
	previewRetryRequested,
	takePhotoFailure,
} from '../capture.actions';
import { listener } from '../capture.listener';
import { selectCameraGate, selectPhotoAccepted, selectPhotoCheckFailed, selectPhotoCheckId, selectPhotoFailed, selectPhotoId, selectPhotoTaking, selectPreview } from '../capture.selectors';
import { CAPTURE_FLOW_ID as flowId, STEP } from '../types';

vi.mock('../api/probeCameraPermission', () => ({ probeCameraPermission: vi.fn() }));
vi.mock('../api/requestCameraPermission', () => ({ requestCameraPermission: vi.fn() }));
vi.mock('../api/takePhoto', () => ({ takePhoto: vi.fn() }));
vi.mock('../api/watchCameraPermission', () => ({ watchCameraPermission: vi.fn(() => Promise.resolve()) }));
vi.mock('../api/unwatchCameraPermission', () => ({ unwatchCameraPermission: vi.fn() }));
vi.mock('../api/openCamera', () => ({ openCamera: vi.fn() }));
vi.mock('../api/closeCamera', () => ({ closeCamera: vi.fn() }));
vi.mock('../api/startPhotoCheck', () => ({ startPhotoCheck: vi.fn() }));
vi.mock('../api/photoCheckFinished', () => ({ photoCheckFinished: vi.fn() }));

type Data = Record<string, Record<string, unknown>>;

/** What a probe or a request answers. */
const GRANTED = true;
const REFUSED = false;

/** The journey's listeners over a run about device `d1` that is on `step` with `data`. */
function on(step: string, data: Data = {}): TestHarness {
	return makeTestHarness(listener, { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, entity: 'd1', data }) });
}

const flow = (harness: TestHarness) => harness.store.getState().flows.byId[flowId];
const gate = (harness: TestHarness) => selectCameraGate(harness.store.getState());

async function send(harness: TestHarness, action: Parameters<TestHarness['store']['dispatch']>[0]): Promise<void> {
	harness.store.dispatch(action);
	await settle();
}

/** A promise the test resolves by hand, for work that is in flight while something else happens. */
function deferred<T>() {
	let resolve: (value: T) => void = () => undefined;
	let reject: (error: Error) => void = () => undefined;
	const promise = new Promise<T>((done, fail) => {
		resolve = done;
		reject = fail;
	});
	return { promise, resolve, reject };
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(probeCameraPermission).mockResolvedValue(REFUSED);
	vi.mocked(requestCameraPermission).mockResolvedValue(REFUSED);
	vi.mocked(takePhoto).mockResolvedValue('p1');
	vi.mocked(openCamera).mockResolvedValue(undefined);
	vi.mocked(startPhotoCheck).mockResolvedValue('c1');
	vi.mocked(photoCheckFinished).mockResolvedValue(true);
});

describe('the camera gate: arriving', () => {
	it('the camera is already allowed: the gate asks nothing and the journey moves on', async () => {
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));

		expect(requestCameraPermission).not.toHaveBeenCalled();
		expect(gate(harness)).toBe('satisfied');
		expect(flow(harness).currentStep).toBe('photo');
	});

	it('the gate shows "checking" while the probe is in flight', async () => {
		const probe = deferred<boolean>();
		vi.mocked(probeCameraPermission).mockReturnValue(probe.promise);
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));
		expect(gate(harness)).toBe('checking');

		probe.resolve(GRANTED);
		await settle();
		expect(flow(harness).currentStep).toBe('photo');
	});

	it('the camera is not allowed yet: the gate asks one time, and yes moves the journey on', async () => {
		vi.mocked(requestCameraPermission).mockResolvedValue(GRANTED);
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));

		expect(requestCameraPermission).toHaveBeenCalledTimes(1);
		expect(flow(harness).currentStep).toBe('photo');
		expect(flow(harness).data.cameraPermission).toEqual({ gate: 'satisfied', requested: true });
	});

	it('the user says no: the gate is blocked and holds the journey', async () => {
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));

		expect(gate(harness)).toBe('blocked');
		expect(flow(harness).currentStep).toBe('cameraPermission');
	});

	it('a gate that is not satisfied refuses flowNext', async () => {
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));

		await send(harness, flowNext({ flowId }));

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'cameraPermission' });
	});

	it('a probe that fails dispatches its failure, and the gate is blocked', async () => {
		vi.mocked(probeCameraPermission).mockRejectedValue(new Error('permissions unavailable'));
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));

		expect(harness.dispatched).toContainEqual(flowGateFailure({ flowId, step: STEP.cameraPermission, failure: thrownFailure('capture/cameraPermission', new Error('permissions unavailable')) }));
		expect(requestCameraPermission).not.toHaveBeenCalled();
		expect(gate(harness)).toBe('blocked');
	});

	it('a request that fails dispatches its failure, and the gate is blocked; the failure does not count as the one time the gate asks', async () => {
		vi.mocked(requestCameraPermission).mockRejectedValue(new Error('NotFoundError'));
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));

		expect(harness.dispatched).toContainEqual(flowGateFailure({ flowId, step: STEP.cameraPermission, failure: thrownFailure('capture/cameraPermission', new Error('NotFoundError')) }));
		expect(flow(harness).data.cameraPermission).toEqual({ gate: 'blocked' });
	});
});

describe('the camera gate: check again', () => {
	it('"Check again" probes again and does not ask a second time', async () => {
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));

		await send(harness, cameraPermissionRecheckRequested());

		expect(probeCameraPermission).toHaveBeenCalledTimes(2);
		expect(requestCameraPermission).toHaveBeenCalledTimes(1);
		expect(gate(harness)).toBe('blocked');
	});

	it('"Check again" after the user allowed the camera in the browser settings moves the journey on', async () => {
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);

		await send(harness, cameraPermissionRecheckRequested());

		expect(flow(harness).currentStep).toBe('photo');
	});

	it('"Check again" goes through the brain: one flowGoto, and the brain commits the step', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });

		await send(harness, cameraPermissionRecheckRequested());

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(1);
		expect(harness.dispatched.filter(flowSetCurrent.match).map((action) => action.payload.step)).toEqual(['cameraPermission']);
	});

	it('"Check again" from another step does nothing', async () => {
		const harness = on('intro');

		await send(harness, cameraPermissionRecheckRequested());

		expect(probeCameraPermission).not.toHaveBeenCalled();
		expect(flow(harness).currentStep).toBe('intro');
	});
});

describe('the camera gate: an event from outside the app', () => {
	it('arriving on the gate starts the watch, and the event of the watch is one action', async () => {
		const harness = on('intro');

		await send(harness, flowNext({ flowId }));
		expect(watchCameraPermission).toHaveBeenCalledTimes(1);

		const [onChange] = vi.mocked(watchCameraPermission).mock.calls[0];
		onChange();
		expect(harness.dispatched.filter(cameraPermissionChanged.match)).toHaveLength(1);
	});

	it('the user allows the camera in the browser settings: the gate is checked again and the journey moves on', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);

		await send(harness, cameraPermissionChanged());

		expect(requestCameraPermission).not.toHaveBeenCalled();
		expect(gate(harness)).toBe('satisfied');
		expect(flow(harness).currentStep).toBe('photo');
	});

	it('the event goes through the brain: one flowGoto, and the brain commits the step', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });

		await send(harness, cameraPermissionChanged());

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(1);
		expect(harness.dispatched.filter(flowSetCurrent.match).map((action) => action.payload.step)).toEqual(['cameraPermission']);
	});

	it('the event on another step does nothing', async () => {
		const harness = on('intro');

		await send(harness, cameraPermissionChanged());

		expect(probeCameraPermission).not.toHaveBeenCalled();
		expect(flow(harness).currentStep).toBe('intro');
	});

	it('the watch stops when the run leaves the gate, is cancelled, or ends', async () => {
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);
		const left = on('intro');
		await send(left, flowNext({ flowId })); // intro -> gate -> photo
		expect(flow(left).currentStep).toBe('photo');
		expect(unwatchCameraPermission).toHaveBeenCalled();

		vi.mocked(unwatchCameraPermission).mockClear();
		const cancelled = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });
		await send(cancelled, flowCancel({ flowId }));
		expect(unwatchCameraPermission).toHaveBeenCalledTimes(1);
	});

	it('the watch stays while the run stays on the gate', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });

		await send(harness, cameraPermissionRecheckRequested());

		expect(flow(harness).currentStep).toBe('cameraPermission');
		expect(unwatchCameraPermission).not.toHaveBeenCalled();
	});
});

describe('the camera gate: a restored run', () => {
	it('a run restored on a blocked gate probes again and does not ask again', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });

		await send(harness, flowGoto({ flowId, step: STEP.cameraPermission }));

		expect(probeCameraPermission).toHaveBeenCalledTimes(1);
		expect(requestCameraPermission).not.toHaveBeenCalled();
		expect(gate(harness)).toBe('blocked');
	});

	it('a run restored while the prompt was open asks again, because no answer was stored', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'checking' } });

		await send(harness, flowGoto({ flowId, step: STEP.cameraPermission }));

		expect(requestCameraPermission).toHaveBeenCalledTimes(1);
	});

	it('a new run asks again: flowStart clears what the last run stored', async () => {
		const harness = on('cameraPermission', { cameraPermission: { gate: 'blocked', requested: true } });

		await send(harness, flowStart({ flowId, entity: 'd1' }));
		await send(harness, flowNext({ flowId }));

		expect(requestCameraPermission).toHaveBeenCalledTimes(1);
	});
});

describe('the camera gate: coming back', () => {
	it('Back to a satisfied gate stays on the gate: the user is not sent forward again', async () => {
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));
		expect(flow(harness).currentStep).toBe('photo');

		await send(harness, flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('cameraPermission');
		expect(gate(harness)).toBe('satisfied');
	});

	it('from a satisfied gate, one tap on Continue moves on', async () => {
		vi.mocked(probeCameraPermission).mockResolvedValue(GRANTED);
		const harness = on('cameraPermission', { cameraPermission: { gate: 'satisfied' } });
		await send(harness, flowGoto({ flowId, step: STEP.cameraPermission }));

		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe('photo');
	});

	it('Back to a gate the user has since closed in the browser settings: the gate is blocked', async () => {
		const harness = on('photo', { cameraPermission: { gate: 'satisfied', requested: true } });

		await send(harness, flowBack({ flowId }));

		expect(gate(harness)).toBe('blocked');
		expect(flow(harness).currentStep).toBe('cameraPermission');
	});
});

describe('the camera gate: work in flight', () => {
	it('an answer that lands after the user left the gate is dropped', async () => {
		const probe = deferred<boolean>();
		vi.mocked(probeCameraPermission).mockReturnValue(probe.promise);
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));

		await send(harness, flowBack({ flowId }));
		probe.resolve(GRANTED);
		await settle();

		expect(flow(harness).currentStep).toBe('intro');
		expect(gate(harness)).toBe('checking');
	});

	it('a question that fails after the user left the gate dispatches its failure and stores nothing', async () => {
		const probe = deferred<boolean>();
		vi.mocked(probeCameraPermission).mockReturnValue(probe.promise);
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));

		await send(harness, flowBack({ flowId }));
		probe.reject(new Error('permissions unavailable'));
		await settle();

		expect(harness.dispatched).toContainEqual(flowGateFailure({ flowId, step: STEP.cameraPermission, failure: thrownFailure('capture/cameraPermission', new Error('permissions unavailable')) }));
		expect(gate(harness)).toBe('checking');
	});

	it('a second arrival replaces the check in flight: the old answer moves nothing', async () => {
		const first = deferred<boolean>();
		vi.mocked(probeCameraPermission).mockReturnValueOnce(first.promise);
		const harness = on('intro');
		await send(harness, flowNext({ flowId }));

		await send(harness, cameraPermissionRecheckRequested());
		first.resolve(GRANTED);
		await settle();

		expect(gate(harness)).toBe('blocked');
		expect(flow(harness).currentStep).toBe('cameraPermission');
	});
});

describe('the photo step', () => {
	it('arriving on the photo step opens the camera, and the step shows "opening" until it is open', async () => {
		const opened = deferred<void>();
		vi.mocked(openCamera).mockReturnValue(opened.promise);
		const harness = on('cameraPermission', { cameraPermission: { gate: 'satisfied' } });

		await send(harness, flowNext({ flowId }));
		expect(selectPreview(harness.store.getState())).toBe('opening');

		opened.resolve();
		await settle();
		expect(selectPreview(harness.store.getState())).toBe('open');
	});

	it('a camera that does not open dispatches its failure and is stored', async () => {
		vi.mocked(openCamera).mockRejectedValue(new Error('NotReadableError'));
		const harness = on('cameraPermission', { cameraPermission: { gate: 'satisfied' } });

		await send(harness, flowNext({ flowId }));

		expect(harness.dispatched).toContainEqual(openCameraFailure({ failure: thrownFailure('capture/openCamera', new Error('NotReadableError')) }));
		expect(selectPreview(harness.store.getState())).toBe('failed');
	});

	it('"Try again" enters the step again through the brain, and the camera opens again', async () => {
		const harness = on('photo', { photo: { preview: 'failed' } });

		await send(harness, previewRetryRequested());

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(1);
		expect(openCamera).toHaveBeenCalledTimes(1);
		expect(selectPreview(harness.store.getState())).toBe('open');
	});

	it('arriving on the photo step clears an old failure and an old "in flight", and keeps the photo', async () => {
		const harness = on('confirm', { photo: { preview: 'open', taking: true, failed: true, photoId: 'p1' } });

		await send(harness, flowBack({ flowId }));

		expect(flow(harness).data.photo).toEqual({ preview: 'open', taking: false, failed: false, photoId: 'p1' });
	});

	it.each([
		['the run moves to another step', flowNext({ flowId })],
		['the user goes back', flowBack({ flowId })],
		['the run is cancelled', flowCancel({ flowId })],
		['a new run starts', flowStart({ flowId, entity: 'd2' })],
	])('the camera is closed when %s', async (_name, action) => {
		const harness = on('photo', { photo: { preview: 'open', photoId: 'p1' } });

		await send(harness, action);

		expect(closeCamera).toHaveBeenCalled();
	});

	it('the camera stays open while the run stays on the photo step', async () => {
		const harness = on('photo', { photo: { preview: 'failed' } });

		await send(harness, previewRetryRequested());

		expect(closeCamera).not.toHaveBeenCalled();
	});

	it('a camera that opens after the user left the step stores nothing', async () => {
		const opened = deferred<void>();
		vi.mocked(openCamera).mockReturnValue(opened.promise);
		const harness = on('cameraPermission', { cameraPermission: { gate: 'satisfied' } });
		await send(harness, flowNext({ flowId }));

		await send(harness, flowBack({ flowId }));
		opened.resolve();
		await settle();

		expect(selectPreview(harness.store.getState())).toBe('opening');
		expect(closeCamera).toHaveBeenCalled();
	});

	it('a camera that fails after the user left the step dispatches its failure and stores nothing', async () => {
		const opened = deferred<void>();
		vi.mocked(openCamera).mockReturnValue(opened.promise);
		const harness = on('cameraPermission', { cameraPermission: { gate: 'satisfied' } });
		await send(harness, flowNext({ flowId }));

		await send(harness, flowBack({ flowId }));
		opened.reject(new Error('NotReadableError'));
		await settle();

		expect(harness.dispatched).toContainEqual(openCameraFailure({ failure: thrownFailure('capture/openCamera', new Error('NotReadableError')) }));
		expect(selectPreview(harness.store.getState())).toBe('opening');
	});

	it('"Take photo" stores the id of the photo of the device and moves on', async () => {
		const harness = on('photo');

		await send(harness, photoTakeRequested());

		expect(takePhoto).toHaveBeenCalledWith('d1');
		expect(selectPhotoId(harness.store.getState())).toBe('p1');
		expect(flow(harness).currentStep).toBe('confirm');
	});

	it('a photo that fails dispatches its failure and is stored, and the journey stays', async () => {
		vi.mocked(takePhoto).mockRejectedValue(new Error('network'));
		const harness = on('photo');

		await send(harness, photoTakeRequested());

		expect(harness.dispatched).toContainEqual(takePhotoFailure({ failure: thrownFailure('capture/takePhoto', new Error('network')) }));
		expect(selectPhotoFailed(harness.store.getState())).toBe(true);
		expect(flow(harness).currentStep).toBe('photo');
	});

	it('a second tap while the photo is in flight does nothing', async () => {
		const saved = deferred<string>();
		vi.mocked(takePhoto).mockReturnValue(saved.promise);
		const harness = on('photo');

		await send(harness, photoTakeRequested());
		expect(selectPhotoTaking(harness.store.getState())).toBe(true);
		await send(harness, photoTakeRequested());
		saved.resolve('p1');
		await settle();

		expect(takePhoto).toHaveBeenCalledTimes(1);
		expect(selectPhotoTaking(harness.store.getState())).toBe(false);
		expect(flow(harness).currentStep).toBe('confirm');
	});

	it('"Take photo" from another step does nothing', async () => {
		const harness = on('intro');

		await send(harness, photoTakeRequested());

		expect(takePhoto).not.toHaveBeenCalled();
	});
});

describe('the confirm step: work that starts with no tap', () => {
	/** A run on the confirm step with photo `p1`, and the data of the confirm step as given. */
	const onConfirm = (confirm: Record<string, unknown> = {}) => on('confirm', { photo: { photoId: 'p1' }, confirm });
	const arrive = (harness: TestHarness) => send(harness, flowGoto({ flowId, step: 'confirm' }));

	it('arriving on the step starts one check of the photo, stores its id with the photo, and stores the answer', async () => {
		const harness = on('photo', { photo: { preview: 'open' } });

		await send(harness, photoTakeRequested());

		expect(startPhotoCheck).toHaveBeenCalledTimes(1);
		expect(startPhotoCheck).toHaveBeenCalledWith('p1');
		expect(photoCheckFinished).toHaveBeenCalledWith('c1');
		expect(flow(harness).data.confirm).toEqual({ checkId: 'c1', checkedPhotoId: 'p1', accepted: true, failed: false });
	});

	it('a return to the step reads the check of the photo again and starts none', async () => {
		const harness = onConfirm({ checkId: 'c1', checkedPhotoId: 'p1', accepted: true });

		await arrive(harness);

		expect(startPhotoCheck).not.toHaveBeenCalled();
		expect(photoCheckFinished).toHaveBeenCalledWith('c1');
		expect(selectPhotoAccepted(harness.store.getState())).toBe(true);
	});

	it('a new photo gets a new check: the check of an older photo does not count, and its answer is cleared first', async () => {
		const answer = deferred<boolean>();
		vi.mocked(startPhotoCheck).mockResolvedValue('c2');
		vi.mocked(photoCheckFinished).mockReturnValue(answer.promise);
		const harness = onConfirm({ checkId: 'c1', checkedPhotoId: 'p0', accepted: true });

		await arrive(harness);

		expect(startPhotoCheck).toHaveBeenCalledWith('p1');
		expect(selectPhotoCheckId(harness.store.getState())).toBe('c2');
		expect(selectPhotoAccepted(harness.store.getState())).toBeNull();
	});

	it('the server does not accept the photo: the answer is stored, and "Done" moves nothing', async () => {
		vi.mocked(photoCheckFinished).mockResolvedValue(false);
		const harness = onConfirm();

		await arrive(harness);
		await send(harness, flowNext({ flowId }));

		expect(selectPhotoAccepted(harness.store.getState())).toBe(false);
		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'confirm' });
	});

	it('"Done" ends the journey after the server accepted the photo', async () => {
		const harness = onConfirm();

		await arrive(harness);
		await send(harness, flowNext({ flowId }));

		expect(flow(harness).status).toBe('completed');
	});

	it('a check with no answer dispatches its failure and is stored, and its id stays: the next arrival reads the same check', async () => {
		vi.mocked(photoCheckFinished).mockRejectedValueOnce(new Error('network'));
		const harness = onConfirm();

		await arrive(harness);
		expect(harness.dispatched).toContainEqual(photoCheckFailure({ failure: thrownFailure('capture/photoCheck', new Error('network')) }));
		expect(selectPhotoCheckFailed(harness.store.getState())).toBe(true);
		await arrive(harness);

		expect(startPhotoCheck).toHaveBeenCalledTimes(1);
		expect(photoCheckFinished).toHaveBeenCalledTimes(2);
		expect(flow(harness).data.confirm).toEqual({ checkId: 'c1', checkedPhotoId: 'p1', accepted: true, failed: false });
	});

	it('an answer that lands after the user left the step is dropped', async () => {
		const answer = deferred<boolean>();
		vi.mocked(photoCheckFinished).mockReturnValue(answer.promise);
		const harness = onConfirm();

		await arrive(harness);
		await send(harness, flowBack({ flowId }));
		answer.resolve(true);
		await settle();

		expect(selectPhotoAccepted(harness.store.getState())).toBeNull();
	});
});
