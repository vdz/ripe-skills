import { restoreFlows } from '@/lib/utils/restoreFlows';
import { appStarted } from '@/store/app/app.actions';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import type { Listener } from '@/store/types';
import { flowGoto, flowsInit } from './flows.actions';

// Only an app with local persistence has this file. Register it in `listener.ts`.
export const listener: Listener[] = [
	// ── LOCAL PERSISTENCE: each declared flow gets its saved run back, when the declaration can still use that run. ──
	{
		actionCreator: stateRestore,
		effect: (action, api) => {
			if (!stateRestore.match(action)) return;
			const saved = action.payload.state.flows;
			// expected: nothing saved for this branch, so each flow stays as declared
			if (!saved) return;
			api.dispatch(flowsInit(restoreFlows(api.getState().flows, saved.byId)));
		},
	},
	// ── LOCAL PERSISTENCE: each run that came back asks its brain for its step, one time, so the work of the step starts again. ──
	// `main.tsx` dispatches `appStarted` after the restore, so each branch has its saved state when the entry effect reads it.
	{
		actionCreator: appStarted,
		effect: (_action, api) => {
			const { items, byId } = api.getState().flows;
			for (const flowId of items) {
				const { status, currentStep } = byId[flowId];
				if (status === 'active' && currentStep !== null) api.dispatch(flowGoto({ flowId, step: currentStep }));
			}
		},
	},
];
