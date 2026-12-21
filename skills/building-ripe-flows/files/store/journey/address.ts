import { isAnyOf } from '@reduxjs/toolkit';
import type { UnknownAction } from '@reduxjs/toolkit';
import { NavigationType } from 'react-router-dom';
import { leftEntry } from '@/lib/modules/router/leftEntry';
import { entriesBackTo, isJourneyEntry, journeyBehind, journeyTrail, startEntry, stepEntry } from '@/lib/utils/journeyHistory';
import type { JourneyMatch } from '@/lib/utils/journeyPath';
import { flowCancel, flowDone, flowGoto, flowSetCurrent, flowStart } from '@/store/flows/flows.actions';
import { prevStep } from '@/store/flows/flows.helpers';
import { selectFlow } from '@/store/flows/flows.selectors';
import type { FlowInstance } from '@/store/flows/types';
import type { ListenerEffect } from '@/store/types';

type ListenerApi = Parameters<ListenerEffect>[1];

/** What the address code needs to know about one journey. Each routed journey declares one, literally. */
export interface JourneyAddress {
	/** The id of the declared flow. */
	flowId: string;
	/** What a pathname names in this journey, or null when it is the address of another screen. */
	match: (pathname: string, steps: string[]) => JourneyMatch | null;
	/** The one address that shows the flow as it is: a step, the result of a completed run, the page after a cancel. */
	pathOf: (flow: FlowInstance) => string;
}

/** The four stored actions that can change the address of a journey. */
export const isFlowMove = isAnyOf(flowStart, flowSetCurrent, flowDone, flowCancel);

/** How long the end of a journey waits for its go-back before it writes the result. A go-back that never lands must not hold the listener. */
const POP_WAIT_MS = 1000;

/** Address to intent. Call it first in the effect of the journey's `setLocation` listener, with the pathname the action carries.
 *  It starts a run, or asks the brain for the step the address names, and then puts the address back when the brain refused. */
export async function applyAddress(api: ListenerApi, journey: JourneyAddress, pathname: string): Promise<void> {
	const { router } = api.extra;
	const { flowId } = journey;
	// the address before this one; read first, because it can only be read before the first await
	const before = api.getOriginalState().router.location;
	if (pathname !== router.state.location.pathname) return; // an older address: the newer one brings its own setLocation
	const flow = selectFlow(api.getState(), flowId);
	if (!flow) return;
	const address = journey.match(pathname, flow.steps);
	if (address === null) return; // the address of another screen
	const finished = flow.status === 'completed' || flow.status === 'cancelled';
	if (flow.status === 'idle' || address.entity !== flow.entity || (finished && address.entry)) {
		// a new run; the flow listener writes the address of its first step
		api.dispatch(flowStart(address.entity === null ? { flowId } : { flowId, entity: address.entity }));
		return;
	}
	if (flow.status === 'active') {
		const asked = address.step ?? flow.currentStep;
		// the user arrives: from a page outside the journey, on the root, or on an entry the journey did not write.
		// The step is asked for even when it is the current one, so the brain commits it and its entry effect runs.
		// The first address after a load is not an arrival: a run that is active then came back from local persistence, and its restore entered the step.
		const arrives = before !== null && (journey.match(before.pathname, flow.steps) === null || address.entry || !isJourneyEntry(router.state.location.state));
		if (asked !== null && (asked !== flow.currentStep || arrives)) api.dispatch(flowGoto({ flowId, step: asked }));
	}
	const resolved = selectFlow(api.getState(), flowId);
	if (!resolved) return;
	if (resolved.currentStep !== flow.currentStep || resolved.status !== flow.status) return; // the flow moved: the flow listener writes that move
	const canonical = journey.pathOf(resolved);
	const { location, historyAction } = router.state;
	if (canonical === location.pathname) return;
	// the root returns to the run in progress: this entry becomes the first entry of the visit
	if (address.entry) {
		await router.navigate(canonical, { replace: true, state: startEntry(historyAction === NavigationType.Push) });
		return;
	}
	// a link to an address the brain refused, from the entry that shows the flow as it is: go back to that entry
	if (historyAction === NavigationType.Push && before !== null && before.pathname === canonical) {
		await router.navigate(-1);
		return;
	}
	const trail = journeyTrail(location.state);
	if (resolved.status === 'active' && resolved.currentStep !== null) {
		// a refused Forward or Back: when an entry behind shows the current step, go back to it and write nothing
		const back = entriesBackTo(location.state, resolved.currentStep);
		if (back > 0) {
			await router.navigate(-back);
			return;
		}
	} else if (isJourneyEntry(location.state)) {
		// an old entry of a finished run, reached by Forward: go back to the page the run ended on
		if (resolved.status === 'cancelled' && journeyBehind(location.state)) {
			await router.navigate(-(trail.length + 1));
			return;
		}
		if (trail.length > 0) {
			await router.navigate(-trail.length);
			return;
		}
	}
	// anything else is corrected in place; the entry keeps its record, because it stays where it is in history
	await router.navigate(canonical, { replace: true, state: location.state });
}

/** Flow to address. Call it from the journey's `isFlowMove` listener, after `isMine`. It writes the address of a
 *  move that began in the flow, with a record on every entry, so Back, Forward and the end of the run land right. */
export async function writeAddress(api: ListenerApi, journey: JourneyAddress, action: UnknownAction): Promise<void> {
	const { router } = api.extra;
	// the flow before this action; read first, because it can only be read before the first await
	const was = selectFlow(api.getOriginalState(), journey.flowId);
	const flow = selectFlow(api.getState(), journey.flowId);
	if (!flow || !was) return;
	const { location } = router.state;
	const shown = journey.match(location.pathname, flow.steps);
	if (shown === null) return; // the user is on another screen
	const canonical = journey.pathOf(flow);
	if (canonical === location.pathname) return; // the move came from the address
	if (flowStart.match(action)) {
		// the first entry of the visit takes the place of the root, so Back from the first step leaves the journey
		await router.navigate(canonical, { replace: true, state: startEntry(router.state.historyAction === NavigationType.Push) });
		return;
	}
	if (flowSetCurrent.match(action)) {
		if (flow.status !== 'active' || flow.currentStep === null) return; // the run ended in the same turn: its end writes the address
		if (flow.currentStep === was.currentStep) return; // the same step was entered again: no move to write
		const back = entriesBackTo(location.state, flow.currentStep);
		// an entry behind shows the step: go back to it, so the browser's Back and the journey's Back agree
		if (back > 0) await router.navigate(-back);
		// an earlier step that no entry behind shows: this entry shows it, and keeps its record
		else if (shown.step === null || flow.steps.indexOf(flow.currentStep) < flow.steps.indexOf(shown.step)) {
			await router.navigate(canonical, { replace: true, state: location.state });
		}
		// progress: a new entry, whose trail gains the step just left
		else await router.navigate(canonical, { state: stepEntry(location.state, shown.step) });
		return;
	}
	const depth = journeyTrail(location.state).length;
	// cancelled, and opened from a page of the app: go back over the journey to that page and write nothing
	if (flowCancel.match(action) && journeyBehind(location.state)) {
		await router.navigate(-(depth + 1));
		return;
	}
	// done or cancelled: go back to the first entry of the journey, then make that entry the result
	if (depth > 0) {
		const left = leftEntry(router, location.key);
		await router.navigate(-depth);
		await Promise.race([left, api.delay(POP_WAIT_MS)]);
	}
	const here = router.state.location.pathname;
	if (journey.match(here, flow.steps) !== null && here !== canonical) await router.navigate(canonical, { replace: true });
}

/** The step a routed journey's Back button returns to: the step the entry behind this one shows. An entry
 *  with no record (a typed address, a link) has none behind it, so the step before in the declared order. */
export function stepBehind(api: ListenerApi, flow: FlowInstance): string | null {
	const trail = journeyTrail(api.extra.router.state.location.state);
	const cameFrom = trail[trail.length - 1];
	return cameFrom !== undefined && flow.steps.includes(cameFrom) ? cameFrom : prevStep(flow);
}
