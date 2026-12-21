import { appStarted } from '@/store/app/app.actions';
import type { Listener } from '@/store/types';
import { eachTick } from '@/store/waits';
import { clockTicked } from './clock.actions';
import { selectTickMs } from './clock.selectors';

export const listener: Listener[] = [
	// ── THE CLOCK: the one place of the app that reads the time. It starts with the app and it does not stop. ──
	{
		actionCreator: appStarted,
		effect: async (_action, api) => {
			const tick = () => api.dispatch(clockTicked({ now: Date.now() }));
			tick();
			await eachTick(api, selectTickMs(api.getState()), tick);
		},
	},
];
