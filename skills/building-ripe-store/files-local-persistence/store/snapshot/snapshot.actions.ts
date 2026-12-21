import { createAction } from '@reduxjs/toolkit';
import type { StateRestorePayload } from './types';

// The boot file dispatches it one time, with the answer of `readSnapshot`. A branch that comes back has a listener entry for it.
export const stateRestore = createAction<StateRestorePayload>('snapshot/stateRestore');
