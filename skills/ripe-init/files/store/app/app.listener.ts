import { setLocation } from '@/store/router/router.actions';
import type { Listener } from '@/store/types';
import { appLoaded } from './app.actions';

export const listener: Listener[] = [
	// ── THE APP IS LOADED: the first location is in the store, so the first screen is on the display. ──
	{
		actionCreator: setLocation,
		effect: (_action, api) => {
			if (api.getState().app.loaded) return;
			api.dispatch(appLoaded());
		},
	},
];
