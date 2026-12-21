import type { RootState } from '@/store';
import { thrownFailure } from '@/store/failure';
import { flowGateFailure, flowNext, setStepData } from '@/store/flows/flows.actions';
import { selectStepData } from '@/store/flows/flows.selectors';
import type { ListenerEffect } from '@/store/types';
import { onStep } from './guards';

type ListenerApi = Parameters<ListenerEffect>[1];

/** One gate step. Each gate declares one, literally, next to the listener of its journey. */
export interface Gate {
	/** The id of the declared flow. */
	flowId: string;
	/** The gate step. It is declared immediately before the first step that needs the precondition. */
	step: string;
	/** Reads whether the precondition holds. It shows the user nothing. It throws when the question itself fails. */
	probe: () => Promise<boolean>;
	/** Asks the user for the precondition: the system prompt. It gives the answer of the user, and throws when the question itself fails.
	 *  A run calls it one time. Leave it out when there is nothing to ask. */
	request?: () => Promise<boolean>;
}

/** Where a gate stands. It is stored in the gate step's data, under `gate`. */
export type GateStatus = 'checking' | 'blocked' | 'satisfied';

/** Where the gate of `step` stands, or null when the run did not reach it. */
export function selectGateStatus(state: RootState, flowId: string, step: string): GateStatus | null {
	const status = selectStepData(state, flowId, step).gate;
	return status === 'checking' || status === 'blocked' || status === 'satisfied' ? status : null;
}

/** The entry effect of a gate step. Call it from the journey's entry listener, after `isMine`.
 *  It probes, asks one time in a run, stores where the gate stands, and asks the brain to move on when the gate is satisfied.
 *  A question that fails dispatches `flowGateFailure`, and the gate is blocked.
 *  A gate that is not satisfied holds the journey: the brain refuses `flowNext` on the gate step until it is. */
export async function checkGate(api: ListenerApi, gate: Gate): Promise<void> {
	const { flowId, step, probe, request } = gate;
	if (!onStep(api, flowId, step)) return;
	// the user came back to a gate that was satisfied: it is checked again, and the user moves on with a tap
	const returned = selectGateStatus(api.getState(), flowId, step) === 'satisfied';
	api.cancelActiveListeners(); // a second arrival replaces the check that is in flight
	if (!returned) api.dispatch(setStepData({ flowId, step, patch: { gate: 'checking' } }));
	let satisfied = false;
	try {
		satisfied = await probe();
		if (!onStep(api, flowId, step)) return;
		if (!satisfied && request && selectStepData(api.getState(), flowId, step).requested !== true) {
			satisfied = await request();
			if (!onStep(api, flowId, step)) return;
			// stored after the answer: a run that was replaced while the prompt was open did not ask yet
			api.dispatch(setStepData({ flowId, step, patch: { requested: true } }));
		}
	} catch (error) {
		api.dispatch(flowGateFailure({ flowId, step, failure: thrownFailure(`${flowId}/${step}`, error) }));
		if (!onStep(api, flowId, step)) return;
	}
	api.dispatch(setStepData({ flowId, step, patch: { gate: satisfied ? 'satisfied' : 'blocked' } }));
	if (satisfied && !returned) api.dispatch(flowNext({ flowId }));
}
