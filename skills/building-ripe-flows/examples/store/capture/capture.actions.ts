import { createAction } from '@reduxjs/toolkit';
import type { FailurePayload } from '@/store/failure';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const cameraPermissionRecheckRequested = createAction('capture/cameraPermissionRecheckRequested');
export const previewRetryRequested = createAction('capture/previewRetryRequested');
export const photoTakeRequested = createAction('capture/photoTakeRequested');

// An event from outside the app: the user changed the camera permission in the browser settings.
export const cameraPermissionChanged = createAction('capture/cameraPermissionChanged');

// A failure of the outside world. No reducer handles these: the step data holds what the screen shows, and the monitoring listener sees the failure.
export const openCameraFailure = createAction<FailurePayload>('capture/openCameraFailure');
export const photoCheckFailure = createAction<FailurePayload>('capture/photoCheckFailure');
export const takePhotoFailure = createAction<FailurePayload>('capture/takePhotoFailure');
