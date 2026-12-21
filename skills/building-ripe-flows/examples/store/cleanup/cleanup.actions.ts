import { createAction } from '@reduxjs/toolkit';
import type { FailurePayload } from '@/store/failure';
import type { TargetTogglePayload } from './types';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const selectTargetToggleRequested = createAction<TargetTogglePayload>('cleanup/selectTargetToggleRequested');

// A failure of the outside world. No reducer handles these: the step data holds what the screen shows, and the monitoring listener sees the failure.
export const cleanStorageFailure = createAction<FailurePayload>('cleanup/cleanStorageFailure');
