import { createReducer } from '@reduxjs/toolkit';
import { clockTicked } from './clock.actions';
import type { ClockState } from './types';

export const initialState: ClockState = {
	now: 0,
	tickMs: 1000,
};

export const clockReducer = createReducer(initialState, (builder) => {
	builder.addCase(clockTicked, (state, action) => {
		state.now = action.payload.now;
	});
});
