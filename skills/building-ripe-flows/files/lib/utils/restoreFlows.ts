import type { FlowInstance, FlowsState } from '@/store/flows/types';

/** The flows the store starts with after a refresh: each declared flow, with its saved run when the declaration can still use it.
 *  The steps always come from the declaration. A saved run is used when it is in progress or completed and its step is still declared;
 *  any other saved value is dropped, and that flow starts as declared. */
export function restoreFlows(declared: FlowsState, saved: unknown): FlowsState {
	if (!isRecord(saved)) return declared;
	const byId: Record<string, FlowInstance> = {};
	for (const flowId of declared.items) {
		byId[flowId] = restoreRun(declared.byId[flowId], saved[flowId]);
	}
	return { ...declared, byId };
}

// ── HELPERS ─────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function restoreRun(flow: FlowInstance, run: unknown): FlowInstance {
	if (!isRecord(run)) return flow;
	const { status, currentStep, data, entity } = run;
	if (status !== 'active' && status !== 'completed') return flow;
	if (typeof currentStep !== 'string' || !flow.steps.includes(currentStep)) return flow;
	return { ...flow, status, currentStep, data: restoreData(flow.steps, data), entity: typeof entity === 'string' ? entity : null };
}

/** The saved data of each step that is still declared. */
function restoreData(steps: string[], data: unknown): FlowInstance['data'] {
	const restored: FlowInstance['data'] = {};
	if (!isRecord(data)) return restored;
	for (const step of steps) {
		const stepData = data[step];
		if (isRecord(stepData)) restored[step] = stepData;
	}
	return restored;
}
