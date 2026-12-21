import type { UnknownAction } from '@reduxjs/toolkit';
import { flowDone, isFlowAction } from '@/store/flows/flows.actions';
import { stepIndex } from '@/store/flows/flows.helpers';
import { selectCurrentStep, selectFlowStatus } from '@/store/flows/flows.selectors';
import type { FlowInstance } from '@/store/flows/types';
import type { ListenerEffect } from '@/store/types';

type ListenerApi = Parameters<ListenerEffect>[1];

/** The action is a flow action for this flow. The first line of every effect that a flow action triggers. */
export function isMine(flowId: string, action: UnknownAction): boolean {
	return isFlowAction(action) && action.payload.flowId === flowId;
}

/** The flow is active and on this step, and no newer run of this listener replaced this run.
 *  A listener asks this before it acts for a step, and again on the line after every `await`. */
export function onStep(api: Pick<ListenerApi, 'getState' | 'signal'>, flowId: string, step: string): boolean {
	if (api.signal.aborted) return false; // a newer arrival replaced this run (`arrivedOn`): the result of this run is old
	const state = api.getState();
	return selectFlowStatus(state, flowId) === 'active' && selectCurrentStep(state, flowId) === step;
}

/** The first line of an entry effect: this flow action left the flow active on this step.
 *  It also stops an older run of the same entry, so the work of the step runs one time for each arrival;
 *  the older run fails its next `onStep`. */
export function arrivedOn(api: Pick<ListenerApi, 'getState' | 'signal' | 'cancelActiveListeners'>, flowId: string, step: string, action: UnknownAction): boolean {
	if (!isMine(flowId, action) || !onStep(api, flowId, step)) return false;
	api.cancelActiveListeners();
	return true;
}

/** The action is the `flowDone` of the child flow `childId`. */
export function isChildDone(action: UnknownAction, childId: string): boolean {
	return flowDone.match(action) && action.payload.flowId === childId;
}

/** A `flowGoto` can show the current step again or return to a step before it. It never goes ahead. */
export function mayReturnTo(flow: FlowInstance, step: string): boolean {
	const target = flow.steps.indexOf(step);
	return target >= 0 && target <= stepIndex(flow);
}
