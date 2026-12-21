import { createAction } from '@reduxjs/toolkit';
import type { FailurePayload } from '@/store/failure';
import type { StateRestorePayload } from './types';

// The boot file dispatches it one time, with the answer of `readSnapshot`. A branch that comes back has a listener entry for it.
export const stateRestore = createAction<StateRestorePayload>('snapshot/stateRestore');

// The persistence module dispatches it when a save fails. No reducer handles it: the failure is for the monitoring listener.
export const stateSaveFailure = createAction<FailurePayload>('snapshot/stateSaveFailure');
