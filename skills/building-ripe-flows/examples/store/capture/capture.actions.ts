import { createAction } from '@reduxjs/toolkit';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const cameraPermissionRecheckRequested = createAction('capture/cameraPermissionRecheckRequested');
export const previewRetryRequested = createAction('capture/previewRetryRequested');
export const photoTakeRequested = createAction('capture/photoTakeRequested');

// An event from outside the app: the user changed the camera permission in the browser settings.
export const cameraPermissionChanged = createAction('capture/cameraPermissionChanged');
