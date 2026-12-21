import { createAction } from '@reduxjs/toolkit';
import type { ClockTickedPayload } from './types';

export const clockTicked = createAction<ClockTickedPayload>('clock/clockTicked');
