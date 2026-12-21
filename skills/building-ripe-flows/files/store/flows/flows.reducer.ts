import { createReducer } from '@reduxjs/toolkit';
import { flowCancel, flowDone, flowSetCurrent, flowsInit, flowStart, setStepData } from './flows.actions';
import { uniqueSteps } from './flows.helpers';
import type { FlowsState } from './types';

// Every journey of the app is declared here, literally. This is the one place a feature edits.
const initialState: FlowsState = {
	items: ['troubleshoot', 'cleanup', 'capture'],
	byId: {
		troubleshoot: {
			status: 'idle',
			steps: uniqueSteps(['triage', 'battery', 'connectivity', 'storage', 'update', 'summary']),
			currentStep: null,
			data: {},
			entity: null,
		},
		cleanup: { status: 'idle', steps: uniqueSteps(['select', 'cleaning', 'summary']), currentStep: null, data: {}, entity: null },
		capture: { status: 'idle', steps: uniqueSteps(['intro', 'cameraPermission', 'photo', 'confirm']), currentStep: null, data: {}, entity: null },
	},
};

export const flowsReducer = createReducer(initialState, (builder) => {
	builder
		// a new run: the first step, no data, and the entity the run is about
		.addCase(flowStart, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow) return;
			flow.status = 'active';
			flow.currentStep = flow.steps[0] ?? null;
			flow.data = {};
			flow.entity = action.payload.entity ?? null;
		})
		// the only case that moves currentStep after a start
		.addCase(flowSetCurrent, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow || !flow.steps.includes(action.payload.step)) return;
			flow.currentStep = action.payload.step;
		})
		.addCase(setStepData, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow) return;
			const { step, patch } = action.payload;
			flow.data[step] = { ...flow.data[step], ...patch };
		})
		// done and cancel change the status only; currentStep stays as it was
		.addCase(flowDone, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (flow) flow.status = 'completed';
		})
		.addCase(flowCancel, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (flow) flow.status = 'cancelled';
		})
		// local persistence: the declared flows, each with its saved run
		.addCase(flowsInit, (_state, action) => action.payload);
});
