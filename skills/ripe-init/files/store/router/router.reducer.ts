import { createReducer } from '@reduxjs/toolkit';
import type { RouterState } from './types';
import { setLocation } from './router.actions';

const initialState: RouterState = {
	location: null,
};

export const routerReducer = createReducer(initialState, (builder) => {
	builder.addCase(setLocation, (state, action) => {
		state.location = action.payload.location;
	});
});
