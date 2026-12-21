import { configureStore } from '@reduxjs/toolkit';
import type { StateFromReducersMapObject } from '@reduxjs/toolkit';
import type { AppRouter } from '@/router/types';
import { initAppListeners } from './listener';
import { appReducer } from './app/app.reducer';
import { clockReducer } from './clock/clock.reducer';
import { devicesReducer } from './devices/devices.reducer';
import { flowsReducer } from './flows/flows.reducer';
import { routerReducer } from './router/router.reducer';
import { troubleshootReducer } from './troubleshoot/troubleshoot.reducer';
import { uiReducer } from './ui/ui.reducer';

/** The app's branches. Exported for the test harness under `__tests__`, which
 *  builds an isolated store with exactly this shape and only the listeners under test. */
export const reducer = {
	app: appReducer,
	clock: clockReducer,
	devices: devicesReducer,
	flows: flowsReducer,
	router: routerReducer,
	troubleshoot: troubleshootReducer,
	ui: uiReducer,
};

/** The store's shape, spelled from the reducer map, so a type can use it before any store exists. */
export type RootState = StateFromReducersMapObject<typeof reducer>;

/** Build the app's store. `router` is the one the app renders, handed to every
 *  listener for its redirects. Called once, from `main.tsx`. */
export function makeStore(router: AppRouter) {
	return configureStore({
		reducer,
		middleware: (getDefaultMiddleware) =>
			getDefaultMiddleware().prepend(initAppListeners({ router }).middleware),
	});
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
