import { createAction } from '@reduxjs/toolkit';

/** The store exists. `main.tsx` dispatches it one time, before the first render. */
export const appStarted = createAction('app/started');
/** The first location is in the store. The app listener dispatches it one time. */
export const appLoaded = createAction('app/loaded');
