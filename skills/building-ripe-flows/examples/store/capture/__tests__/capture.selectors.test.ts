import { describe, expect, it } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { RootState } from '@/store';
import { selectPhotoChecking, selectPhotoTakeDisabled } from '../capture.selectors';
import { CAPTURE_FLOW_ID } from '../types';

type Data = Record<string, Record<string, unknown>>;

/** The state of a run on `step` with `data`. */
function stateWith(step: string, data: Data): RootState {
	return makeTestHarness([], { preloadedState: flowsWith(CAPTURE_FLOW_ID, { status: 'active', currentStep: step, entity: 'd1', data }) }).store.getState();
}

describe('selectPhotoTakeDisabled', () => {
	it('is false while the camera is open and no photo is in flight', () => {
		expect(selectPhotoTakeDisabled(stateWith('photo', { photo: { preview: 'open' } }))).toBe(false);
	});

	it.each(['opening', 'failed'])('is true while the camera is %s', (preview) => {
		expect(selectPhotoTakeDisabled(stateWith('photo', { photo: { preview } }))).toBe(true);
	});

	it('is true while a photo is in flight', () => {
		expect(selectPhotoTakeDisabled(stateWith('photo', { photo: { preview: 'open', taking: true } }))).toBe(true);
	});
});

describe('selectPhotoChecking', () => {
	it('is true while the server has no answer', () => {
		expect(selectPhotoChecking(stateWith('confirm', { photo: { photoId: 'p1' } }))).toBe(true);
	});

	it.each([true, false])('is false once the server answered %s', (accepted) => {
		expect(selectPhotoChecking(stateWith('confirm', { confirm: { accepted } }))).toBe(false);
	});

	it('is false when the check failed', () => {
		expect(selectPhotoChecking(stateWith('confirm', { confirm: { failed: true } }))).toBe(false);
	});
});
