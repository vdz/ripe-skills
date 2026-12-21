import { isAnyOf } from '@reduxjs/toolkit';
import { toggleTarget } from '@/lib/utils/cleanup/toggleTarget';
import { thrownFailure } from '@/store/failure';
import { flowBack, flowDone, flowGoto, flowNext, flowSetCurrent, flowStart, setStepData } from '@/store/flows/flows.actions';
import { nextStep, prevStep } from '@/store/flows/flows.helpers';
import { selectFlow } from '@/store/flows/flows.selectors';
import { arrivedOn, isMine, onStep } from '@/store/journey/guards';
import type { Listener } from '@/store/types';
import { cleanStorage } from './api/cleanStorage';
import { cleanStorageFailure, selectTargetToggleRequested } from './cleanup.actions';
import { selectCleanupTargets } from './cleanup.selectors';
import { CLEANUP_FLOW_ID as FLOW_ID, STEP } from './types';

export const listener: Listener[] = [
	// ── THE BRAIN: a linear journey. Next is the next declared step, and the last step ends the flow. ──
	{
		actionCreator: flowNext,
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			const state = api.getState();
			const flow = selectFlow(state, FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			if (flow.currentStep === STEP.select && selectCleanupTargets(state).length === 0) return; // nothing chosen: no move
			const step = nextStep(flow);
			if (step === null) api.dispatch(flowDone({ flowId: FLOW_ID }));
			else api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		},
	},
	{
		actionCreator: flowBack,
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			const flow = selectFlow(api.getState(), FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			if (flow.currentStep !== STEP.cleaning) return; // files that are deleted stay deleted: Back only leaves a cleanup that failed
			const step = prevStep(flow);
			if (step !== null) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		},
	},
	{
		// this journey has no address, so a goto never returns to an earlier step: it enters the current step again, after a restore
		actionCreator: flowGoto,
		effect: (action, api) => {
			if (!flowGoto.match(action) || !isMine(FLOW_ID, action)) return;
			const flow = selectFlow(api.getState(), FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			if (action.payload.step === flow.currentStep) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: action.payload.step }));
		},
	},

	// ── ENTRY: the cleaning step does the work when the flow arrives on it. ──
	{
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.cleaning, action)) return; // a second arrival replaces the cleanup that is in flight
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.cleaning, patch: { failed: false } }));
			try {
				const freedGB = await cleanStorage(selectCleanupTargets(api.getState()));
				if (!onStep(api, FLOW_ID, STEP.cleaning)) return;
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.cleaning, patch: { freedGB } }));
				api.dispatch(flowNext({ flowId: FLOW_ID }));
			} catch (error) {
				api.dispatch(cleanStorageFailure({ failure: thrownFailure('cleanup/cleanStorage', error) }));
				if (onStep(api, FLOW_ID, STEP.cleaning)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.cleaning, patch: { failed: true } }));
			}
		},
	},

	// ── NAMED REQUESTS: a tap that does work. ──
	{
		actionCreator: selectTargetToggleRequested,
		effect: (action, api) => {
			if (!selectTargetToggleRequested.match(action) || !onStep(api, FLOW_ID, STEP.select)) return;
			const targets = toggleTarget(selectCleanupTargets(api.getState()), action.payload.target);
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.select, patch: { targets } }));
		},
	},
];
