import { isAnyOf } from '@reduxjs/toolkit';
import { flowBack, flowCancel, flowDone, flowGoto, flowNext, flowSetCurrent, flowStart, setStepData } from '@/store/flows/flows.actions';
import { nextStep } from '@/store/flows/flows.helpers';
import { selectFlow, selectFlowEntity } from '@/store/flows/flows.selectors';
import { stepBehind } from '@/store/journey/address';
import { checkGate } from '@/store/journey/gate';
import type { Gate } from '@/store/journey/gate';
import { arrivedOn, isMine, mayReturnTo, onStep } from '@/store/journey/guards';
import { thrownFailure } from '@/store/failure';
import type { Listener } from '@/store/types';
import { closeCamera } from './api/closeCamera';
import { openCamera } from './api/openCamera';
import { photoCheckFinished } from './api/photoCheckFinished';
import { probeCameraPermission } from './api/probeCameraPermission';
import { requestCameraPermission } from './api/requestCameraPermission';
import { startPhotoCheck } from './api/startPhotoCheck';
import { takePhoto } from './api/takePhoto';
import { unwatchCameraPermission } from './api/unwatchCameraPermission';
import { watchCameraPermission } from './api/watchCameraPermission';
import {
	cameraPermissionChanged,
	cameraPermissionRecheckRequested,
	openCameraFailure,
	photoCheckFailure,
	photoTakeRequested,
	previewRetryRequested,
	takePhotoFailure,
} from './capture.actions';
import { selectCameraGate, selectPhotoAccepted, selectPhotoCheckId, selectPhotoId, selectPhotoTaking } from './capture.selectors';
import { CAPTURE_FLOW_ID as FLOW_ID, STEP } from './types';

// The gate is declared immediately before the photo step, the first step that needs the camera.
const cameraGate: Gate = {
	flowId: FLOW_ID,
	step: STEP.cameraPermission,
	probe: probeCameraPermission,
	request: requestCameraPermission,
};

export const listener: Listener[] = [
	// ── THE BRAIN: the three requests. Only these effects commit a step of this journey. ──
	{
		actionCreator: flowNext,
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			const state = api.getState();
			const flow = selectFlow(state, FLOW_ID);
			if (!flow || flow.status !== 'active') return;
			if (flow.currentStep === STEP.cameraPermission && selectCameraGate(state) !== 'satisfied') return; // the gate holds the journey
			if (flow.currentStep === STEP.confirm && selectPhotoAccepted(state) !== true) return; // the server did not accept the photo: no move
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

	// ── ENTRY: what a step does when the flow arrives on it. A refresh enters the step again, so each effect is safe to repeat. ──
	{
		// the gate: probe, ask one time, store where it stands, move on when it is satisfied
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			await checkGate(api, cameraGate);
		},
	},
	{
		// the gate step watches the answer of the browser: a change from outside the app arrives as `cameraPermissionChanged`
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.cameraPermission, action)) return;
			void watchCameraPermission(() => api.dispatch(cameraPermissionChanged()));
		},
	},
	{
		// the photo step opens the camera; its component only shows the camera that is open
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.photo, action)) return; // a second arrival replaces the open that is in flight
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { preview: 'opening', taking: false, failed: false } }));
			try {
				await openCamera();
				if (!onStep(api, FLOW_ID, STEP.photo)) return;
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { preview: 'open' } }));
			} catch (error) {
				api.dispatch(openCameraFailure({ failure: thrownFailure('capture/openCamera', error) }));
				if (onStep(api, FLOW_ID, STEP.photo)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { preview: 'failed' } }));
			}
		},
	},
	{
		// the confirm step starts its work with no tap: the server checks the photo. One check for each photo: a refresh and a return join it.
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: async (action, api) => {
			if (!arrivedOn(api, FLOW_ID, STEP.confirm, action)) return; // a second arrival replaces the wait that is in flight
			const photoId = selectPhotoId(api.getState());
			if (photoId === null) return;
			let checkId = selectPhotoCheckId(api.getState());
			try {
				if (checkId === null) {
					// the server holds no check of this photo: start one, and store its id with the photo that it is for
					api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.confirm, patch: { checkId: null, checkedPhotoId: null, accepted: null, failed: false } }));
					checkId = await startPhotoCheck(photoId);
					if (!onStep(api, FLOW_ID, STEP.confirm)) return;
					api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.confirm, patch: { checkId, checkedPhotoId: photoId } }));
				} else {
					api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.confirm, patch: { failed: false } }));
				}
				// the id stays when the check is over: a later arrival reads the answer again and starts nothing
				const accepted = await photoCheckFinished(checkId);
				if (!onStep(api, FLOW_ID, STEP.confirm)) return;
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.confirm, patch: { accepted } }));
			} catch (error) {
				api.dispatch(photoCheckFailure({ failure: thrownFailure('capture/photoCheck', error) }));
				if (onStep(api, FLOW_ID, STEP.confirm)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.confirm, patch: { failed: true } }));
			}
		},
	},
	{
		// what a step holds open is closed when the run is not on that step
		matcher: isAnyOf(flowStart, flowSetCurrent, flowDone, flowCancel),
		effect: (action, api) => {
			if (!isMine(FLOW_ID, action)) return;
			if (!onStep(api, FLOW_ID, STEP.cameraPermission)) unwatchCameraPermission();
			if (!onStep(api, FLOW_ID, STEP.photo)) closeCamera();
		},
	},

	// ── NAMED REQUESTS: a tap that does work. ──
	{
		// "Check again", and a change from outside the app: the gate step is entered again through the brain, so its entry effect runs
		matcher: isAnyOf(cameraPermissionRecheckRequested, cameraPermissionChanged),
		effect: (_action, api) => {
			if (!onStep(api, FLOW_ID, STEP.cameraPermission)) return;
			api.dispatch(flowGoto({ flowId: FLOW_ID, step: STEP.cameraPermission }));
		},
	},
	{
		// "Try again": the photo step is entered again through the brain, so the camera opens again
		actionCreator: previewRetryRequested,
		effect: (_action, api) => {
			if (!onStep(api, FLOW_ID, STEP.photo)) return;
			api.dispatch(flowGoto({ flowId: FLOW_ID, step: STEP.photo }));
		},
	},
	{
		actionCreator: photoTakeRequested,
		effect: async (_action, api) => {
			if (!onStep(api, FLOW_ID, STEP.photo)) return;
			if (selectPhotoTaking(api.getState())) return; // the photo is in flight: a second tap does nothing
			const deviceId = selectFlowEntity(api.getState(), FLOW_ID);
			if (deviceId === null) return;
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { taking: true, failed: false } }));
			try {
				const photoId = await takePhoto(deviceId);
				if (!onStep(api, FLOW_ID, STEP.photo)) return;
				api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { taking: false, photoId } }));
				api.dispatch(flowNext({ flowId: FLOW_ID }));
			} catch (error) {
				api.dispatch(takePhotoFailure({ failure: thrownFailure('capture/takePhoto', error) }));
				if (onStep(api, FLOW_ID, STEP.photo)) api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.photo, patch: { taking: false, failed: true } }));
			}
		},
	},
];
