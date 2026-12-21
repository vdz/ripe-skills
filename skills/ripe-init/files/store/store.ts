import { configureStore } from '@reduxjs/toolkit';
import type { StateFromReducersMapObject } from '@reduxjs/toolkit';
import type { AppRouter } from '@/router/types';
import { initAppListeners } from './listener';
import { appReducer } from './app/app.reducer';
import { routerReducer } from './router/router.reducer';

/** The app's branches. Exported for the test harness under `__tests__`, which
 *  builds an isolated store with exactly this shape and only the listeners under test. */
export const reducer = {
	app: appReducer,
	router: routerReducer,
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
