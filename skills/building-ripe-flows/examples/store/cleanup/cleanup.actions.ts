import { createAction } from '@reduxjs/toolkit';
import type { TargetTogglePayload } from './types';

// One tap, one action. A tap that only moves dispatches flowNext or flowBack; a tap that also does work dispatches one of these.
export const selectTargetToggleRequested = createAction<TargetTogglePayload>('cleanup/selectTargetToggleRequested');
