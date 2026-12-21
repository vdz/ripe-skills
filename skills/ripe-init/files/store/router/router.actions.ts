import { createAction } from '@reduxjs/toolkit';
import type { SetLocationPayload } from './types';

export const setLocation = createAction<SetLocationPayload>('router/setLocation');
