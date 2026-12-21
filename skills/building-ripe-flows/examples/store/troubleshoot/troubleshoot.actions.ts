import { createAction } from '@reduxjs/toolkit';
import type { FailurePayload } from '@/store/failure';
import type { RerunPayload, TriageSubmitPayload } from './types';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const triageSubmitRequested = createAction<TriageSubmitPayload>('troubleshoot/triageSubmitRequested');
export const storageCleanupRequested = createAction('troubleshoot/storageCleanupRequested');
export const updateInstallRequested = createAction('troubleshoot/updateInstallRequested');

// Retry: with a step, the step is entered again; with none, the journey starts again.
export const rerun = createAction<RerunPayload>('troubleshoot/rerun');

// A failure of the outside world. No reducer handles these: the step data holds what the screen shows, and the monitoring listener sees the failure.
export const checkConnectivityFailure = createAction<FailurePayload>('troubleshoot/checkConnectivityFailure');
export const installFinishedFailure = createAction<FailurePayload>('troubleshoot/installFinishedFailure');
export const startInstallFailure = createAction<FailurePayload>('troubleshoot/startInstallFailure');
