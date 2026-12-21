import { isAnyOf } from '@reduxjs/toolkit';
import { setMonitoringContext } from '@/shared/api/monitoring';
import { flowSetCurrent, flowStart } from '@/store/flows/flows.actions';
import { selectCurrentStep } from '@/store/flows/flows.selectors';
import type { Listener } from '@/store/types';

// Register it in `listener.ts`, after the listener of the monitoring context.
export const listener: Listener[] = [
	// ── THE MONITORING CONTEXT: each later report says which flow and which step the user was in. ──
	{
		matcher: isAnyOf(flowStart, flowSetCurrent),
		effect: (action, api) => {
			if (!flowStart.match(action) && !flowSetCurrent.match(action)) return;
			const { flowId } = action.payload;
			setMonitoringContext({ flow: flowId, step: selectCurrentStep(api.getState(), flowId) ?? undefined });
		},
	},
];
