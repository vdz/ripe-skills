import { isAnyOf } from '@reduxjs/toolkit';
import { afterCheck, routeFromTriage } from '@/lib/utils/troubleshoot/decide';
import { CLEANUP_FLOW_ID } from '@/store/cleanup/types';
import { selectCleanupFreedGB } from '@/store/cleanup/cleanup.selectors';
import { flowBack, flowCancel, flowDone, flowGoto, flowNext, flowSetCurrent, flowStart, setStepData } from '@/store/flows/flows.actions';
import { selectFlow, selectFlowStatus } from '@/store/flows/flows.selectors';
import { thrownFailure } from '@/store/failure';
import { stepBehind } from '@/store/journey/address';
import { arrivedOn, isChildDone, isMine, mayReturnTo, onStep } from '@/store/journey/guards';
import type { Listener } from '@/store/types';
import { checkConnectivity } from './api/checkConnectivity';
import { installFinished } from './api/installFinished';
import { startInstall } from './api/startInstall';
import {
	checkConnectivityFailure,
	installFinishedFailure,
	rerun,
	startInstallFailure,
	storageCleanupRequested,
	triageSubmitRequested,
	updateInstallRequested,
} from './troubleshoot.actions';
import { selectDrainsFast, selectOnline, selectSymptom, selectUpdateInstallId, selectUpdateInstalling } from './troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID as FLOW_ID } from './types';

export const listener: Listener[] = [
	// ── THE BRAIN: the three requests. Only these effects commit a step of this journey. ──
	{
		actionCreator: flowNext,
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			const state = api.getState();
			const flow = selectFlow(state, FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			const symptom = selectSymptom(state);
			switch (flow.currentStep) {
				case STEP.triage:
					if (symptom === null) return; // no answer: no move
					api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: routeFromTriage(symptom) }));
					return;
				case STEP.battery:
					if (selectDrainsFast(state) === null) return; // no answer: no move
					api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: afterCheck(symptom, STEP.battery, flow.steps) }));
					return;
				case STEP.connectivity:
					if (selectOnline(state) === null) return; // the check has no result yet: no move
					api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: afterCheck(symptom, STEP.connectivity, flow.steps) }));
					return;
				case STEP.storage:
					api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: afterCheck(symptom, STEP.storage, flow.steps) }));
					return;
				case STEP.update:
					api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: STEP.summary }));
					return;
				case STEP.summary:
					api.dispatch(flowDone({ flowId: FLOW_ID }));
					return;
			}
		},
	},
	{
		actionCreator: flowBack,
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			const flow = selectFlow(api.getState(), FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			const step = stepBehind(api, flow);
			if (step !== null) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		},
	},
	{
		actionCreator: flowGoto,
		effect: (action, api) => {
			if (!flowGoto.match(action) || !isMine(FLOW_ID, action)) return;
			const flow = selectFlow(api.getState(), FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			if (mayReturnTo(flow, action.payload.step)) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: action.payload.step }));
		},
	},

	// ── ENTRY: what a step does when the flow arrives on it. A refresh and a retry enter the step again, so the effect is safe to repeat. ──
	{
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.connectivity, action)) return; // a second arrival replaces the check that is in flight
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.connectivity, patch: { online: null, failed: false } }));
			try {
				const online = await checkConnectivity();
				if (onStep(api, FLOW_ID, STEP.connectivity)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.connectivity, patch: { online } }));
			} catch (error) {
				api.dispatch(checkConnectivityFailure({ failure: thrownFailure('troubleshoot/checkConnectivity', error) }));
				if (onStep(api, FLOW_ID, STEP.connectivity)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.connectivity, patch: { failed: true } }));
			}
		},
	},

	{
		// the update step shows the install that the server holds. A refresh and a return read that install again; they start none.
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.update, action)) return; // a second arrival replaces the wait that is in flight
			const installId = selectUpdateInstallId(api.getState());
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installing: installId !== null, failed: false } }));
			if (installId === null) return; // the server holds no install of this run: the step waits for the tap
			try {
				const installed = await installFinished(installId);
				if (!onStep(api, FLOW_ID, STEP.update)) return;
				if (!installed) {
					// the server says that the install failed. It is over, so its id goes: the next tap starts a new one
					api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installId: null, installing: false, failed: true } }));
					return;
				}
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installId: null, installing: false, installed: true } }));
				api.dispatch(flowNext({ flowId: FLOW_ID }));
			} catch (error) {
				// no answer arrived. The server can still hold the install, so the id stays: the next arrival or tap reads again
				api.dispatch(installFinishedFailure({ failure: thrownFailure('troubleshoot/installFinished', error) }));
				if (onStep(api, FLOW_ID, STEP.update)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installing: false, failed: true } }));
			}
		},
	},

	// ── NAMED REQUESTS: a tap that does work. Each effect ends in a request to the brain, so the brain decides the move. ──
	{
		actionCreator: triageSubmitRequested,
		effect: (action, api) => {
			if (!triageSubmitRequested.match(action) || !onStep(api, FLOW_ID, STEP.triage)) return;
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.triage, patch: { symptom: action.payload.symptom } }));
			api.dispatch(flowNext({ flowId: FLOW_ID }));
		},
	},
	{
		// the tap starts the install and stores its id. It does not wait for the install: the entry of the step does that
		actionCreator: updateInstallRequested,
		effect: async (_action, api) => {
			if (!onStep(api, FLOW_ID, STEP.update)) return;
			if (selectUpdateInstalling(api.getState())) return; // the install is in flight: a second tap does nothing
			if (selectUpdateInstallId(api.getState()) !== null) {
				// the server holds an install whose answer did not arrive: enter the step again to read it, and start none
				api.dispatch(flowGoto({ flowId: FLOW_ID, step: STEP.update }));
				return;
			}
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installing: true, failed: false } }));
			try {
				const installId = await startInstall();
				if (!onStep(api, FLOW_ID, STEP.update)) return;
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installId } }));
				api.dispatch(flowGoto({ flowId: FLOW_ID, step: STEP.update })); // enter the step again: its entry waits for the install
			} catch (error) {
				api.dispatch(startInstallFailure({ failure: thrownFailure('troubleshoot/startInstall', error) }));
				if (onStep(api, FLOW_ID, STEP.update)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { installing: false, failed: true } }));
			}
		},
	},
	{
		actionCreator: rerun,
		effect: (action, api) => {
			if (!rerun.match(action)) return;
			const { step } = action.payload;
			if (step === undefined) api.dispatch(flowStart({ flowId: FLOW_ID }));
			else if (onStep(api, FLOW_ID, step)) api.dispatch(flowGoto({ flowId: FLOW_ID, step })); // through the brain: only the brain commits a step
		},
	},

	// ── SUB-FLOW: the storage step runs the cleanup journey as a child. ──
	{
		actionCreator: storageCleanupRequested,
		effect: (_action, api) => {
			if (!onStep(api, FLOW_ID, STEP.storage)) return;
			api.dispatch(flowStart({ flowId: CLEANUP_FLOW_ID }));
		},
	},
	{
		// the child is done: its result becomes this step's data, and the parent moves on
		actionCreator: flowDone,
		effect: (action, api) => {
			if (!isChildDone(action, CLEANUP_FLOW_ID) || !onStep(api, FLOW_ID, STEP.storage)) return;
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.storage, patch: { freedGB: selectCleanupFreedGB(api.getState()) } }));
			api.dispatch(flowNext({ flowId: FLOW_ID }));
		},
	},
	{
		// the parent left the storage step or was cancelled: a child that is still active is cancelled with it
		matcher: isAnyOf(flowSetCurrent, flowCancel),
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action) || onStep(api, FLOW_ID, STEP.storage)) return;
			if (selectFlowStatus(api.getState(), CLEANUP_FLOW_ID) === 'active') api.dispatch(flowCancel({ flowId: CLEANUP_FLOW_ID }));
		},
	},
];
