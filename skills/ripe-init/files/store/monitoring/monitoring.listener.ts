import type { Listener } from '@/store/types';
import { setLocation } from '@/store/router/router.actions';
import { setMonitoringContext } from '@/shared/api/monitoring';

export const listener: Listener[] = [
	{
		actionCreator: setLocation,
		effect: (action) => {
			if (!setLocation.match(action)) return;
			setMonitoringContext({ route: action.payload.location.pathname });
		},
	},
];
