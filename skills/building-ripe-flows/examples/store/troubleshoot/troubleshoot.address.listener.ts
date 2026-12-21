import { matchTroubleshootPath, troubleshootPath } from '@/lib/utils/troubleshoot/troubleshootPath';
import { applyAddress, isFlowMove, writeAddress } from '@/store/journey/address';
import type { JourneyAddress } from '@/store/journey/address';
import { isMine } from '@/store/journey/guards';
import { setLocation } from '@/store/router/router.actions';
import type { Listener } from '@/store/types';
import { TROUBLESHOOT_FLOW_ID } from './types';

const journey: JourneyAddress = {
	flowId: TROUBLESHOOT_FLOW_ID,
	match: matchTroubleshootPath,
	pathOf: troubleshootPath,
};

// Registered after every other listener in `listener.ts`, so each effect reads the flow after the brain has decided.
export const listener: Listener[] = [
	{
		// address to intent
		actionCreator: setLocation,
		effect: async (action, api) => {
			if (!setLocation.match(action)) return;
			await applyAddress(api, journey, action.payload.location.pathname);
		},
	},
	{
		// flow to address
		matcher: isFlowMove,
		effect: async (action, api) => {
			if (!isMine(journey.flowId, action)) return;
			await writeAddress(api, journey, action);
		},
	},
];
