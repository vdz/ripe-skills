import { createReducer } from '@reduxjs/toolkit';
import type { AppState } from './types';
import { appLoaded } from './app.actions';

export const initialState: AppState = {
	loaded: false,
};

export const appReducer = createReducer(initialState, (builder) => {
	builder.addCase(appLoaded, (state) => {
		state.loaded = true;
	});
});
