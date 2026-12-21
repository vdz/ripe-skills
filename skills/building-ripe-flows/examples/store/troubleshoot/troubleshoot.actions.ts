import { createAction } from '@reduxjs/toolkit';
import type { RerunPayload, TriageSubmitPayload } from './types';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const triageSubmitRequested = createAction<TriageSubmitPayload>('troubleshoot/triageSubmitRequested');
export const storageCleanupRequested = createAction('troubleshoot/storageCleanupRequested');
export const updateInstallRequested = createAction('troubleshoot/updateInstallRequested');

// Retry: with a step, the step is entered again; with none, the journey starts again.
export const rerun = createAction<RerunPayload>('troubleshoot/rerun');
