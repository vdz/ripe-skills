import { selectStepData } from '@/store/flows/flows.selectors';
import { selectGateStatus } from '@/store/journey/gate';
import type { GateStatus } from '@/store/journey/gate';
import type { RootState } from '@/store';
import { CAPTURE_FLOW_ID, STEP } from './types';
import type { PreviewStatus } from './types';

// Step data is stored as unknown values. Each selector here reads one value and gives it its type,
// so every reader gets a typed value and no reader casts.

const stepData = (state: RootState, step: string) => selectStepData(state, CAPTURE_FLOW_ID, step);

/** Where the camera gate stands, or null when the run did not reach it. */
export const selectCameraGate = (state: RootState): GateStatus | null => selectGateStatus(state, CAPTURE_FLOW_ID, STEP.cameraPermission);

/** Where the camera preview stands, or null when the run did not reach the photo step. */
export const selectPreview = (state: RootState): PreviewStatus | null => {
	const value = stepData(state, STEP.photo).preview;
	return value === 'opening' || value === 'open' || value === 'failed' ? value : null;
};

/** True while the photo is saved: the work is in flight, and a second tap does nothing. */
export const selectPhotoTaking = (state: RootState): boolean => stepData(state, STEP.photo).taking === true;

export const selectPhotoFailed = (state: RootState): boolean => stepData(state, STEP.photo).failed === true;

/** The id of the photo the run took, or null before the user takes it. */
export const selectPhotoId = (state: RootState): string | null => {
	const value = stepData(state, STEP.photo).photoId;
	return typeof value === 'string' ? value : null;
};

/** The id of the check that the server holds for the photo of this run, or null. A check of an older photo does not count. */
export const selectPhotoCheckId = (state: RootState): string | null => {
	const { checkId, checkedPhotoId } = stepData(state, STEP.confirm);
	return typeof checkId === 'string' && checkedPhotoId === selectPhotoId(state) ? checkId : null;
};

/** What the server said about the photo: true, false, or null while it has no answer. */
export const selectPhotoAccepted = (state: RootState): boolean | null => {
	const value = stepData(state, STEP.confirm).accepted;
	return typeof value === 'boolean' ? value : null;
};

export const selectPhotoCheckFailed = (state: RootState): boolean => stepData(state, STEP.confirm).failed === true;

/** True while "Take photo" waits: the camera is not open, or a photo is in flight. */
export const selectPhotoTakeDisabled = (state: RootState): boolean => selectPreview(state) !== 'open' || selectPhotoTaking(state);

/** True while the server checks the photo: it has no answer, and the check did not fail. */
export const selectPhotoChecking = (state: RootState): boolean => selectPhotoAccepted(state) === null && !selectPhotoCheckFailed(state);
