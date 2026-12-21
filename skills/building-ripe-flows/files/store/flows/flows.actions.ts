import { createAction, isAnyOf } from '@reduxjs/toolkit';
import type { FlowGateFailurePayload, FlowGotoPayload, FlowIdPayload, FlowSetCurrentPayload, FlowsState, FlowStartPayload, SetStepDataPayload } from './types';

// Stored: the reducer handles these five.
export const flowStart = createAction<FlowStartPayload>('flows/start');
export const flowSetCurrent = createAction<FlowSetCurrentPayload>('flows/setCurrent'); // the only action that moves currentStep after a start
export const setStepData = createAction<SetStepDataPayload>('flows/setStepData');
export const flowDone = createAction<FlowIdPayload>('flows/done');
export const flowCancel = createAction<FlowIdPayload>('flows/cancel');

// Requests: no reducer handles these three. The journey's brain listener decides, then commits with flowSetCurrent.
export const flowNext = createAction<FlowIdPayload>('flows/next');
export const flowBack = createAction<FlowIdPayload>('flows/back');
export const flowGoto = createAction<FlowGotoPayload>('flows/goto');

// Local persistence: the flows as `restoreFlows` gives them. `flows.listener.ts` dispatches it for `stateRestore`. It is for every flow, so it has no `flowId`.
export const flowsInit = createAction<FlowsState>('flows/init');

// A failure: the question of a gate failed. No reducer handles it, and it is not a request: `checkGate` dispatches it for the monitoring listener.
export const flowGateFailure = createAction<FlowGateFailurePayload>('flows/gateFailure');

/** Any of the eight actions of one flow. Every one of them carries the `flowId` it is for. */
export const isFlowAction = isAnyOf(flowStart, flowSetCurrent, setStepData, flowDone, flowCancel, flowNext, flowBack, flowGoto);
