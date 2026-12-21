import { createReducer } from '@reduxjs/toolkit';
import { triageSubmitRequested } from './troubleshoot.actions';
import type { TroubleshootState } from './types';

const initialState: TroubleshootState = {
	lastSymptom: null,
};

// The feature's own state, next to the flow engine and apart from it. This reducer handles an action of a step and
// stores what the feature keeps. It handles no engine action, so it cannot move the journey: the run changes only through the engine actions.
export const troubleshootReducer = createReducer(initialState, (builder) => {
	builder.addCase(triageSubmitRequested, (state, action) => {
		state.lastSymptom = action.payload.symptom;
	});
});
