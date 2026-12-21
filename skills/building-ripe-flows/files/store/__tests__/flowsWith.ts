import { flowsReducer } from '@/store/flows/flows.reducer';
import type { FlowInstance } from '@/store/flows/types';
import type { RootState } from '@/store';

/** Preloaded state in which the declared flow `flowId` is as `patch` says, and every other flow is as declared. */
export function flowsWith(flowId: string, patch: Partial<FlowInstance>): Partial<RootState> {
	const flows = flowsReducer(undefined, { type: '@@init' });
	return { flows: { ...flows, byId: { ...flows.byId, [flowId]: { ...flows.byId[flowId], ...patch } } } };
}
