import { configureStore, createListenerMiddleware, isAction } from '@reduxjs/toolkit';
import type { EnhancedStore, Middleware, UnknownAction } from '@reduxjs/toolkit';
import { createMemoryRouter } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import type { AppRouter } from '@/router/types';
import type { Listener, ListenerExtra } from '@/store/types';
import { reducer } from '@/store/store';
import type { RootState, AppDispatch } from '@/store/store';
import { registerListener } from '@/store/listener';

export interface TestHarness {
	/** The isolated store under test, with the supplied listeners wired in. */
	store: EnhancedStore<RootState>;
	/** Every action that has flowed through the middleware chain. */
	dispatched: UnknownAction[];
	/** The router the listeners navigate, for a test to read where they sent it. */
	router: AppRouter;
}

export interface TestHarnessOptions {
	/** State to start from. Branches left out keep their reducer defaults. */
	preloadedState?: Partial<RootState>;
	/** The router the listeners are handed. Defaults to `makeTestRouter()`. */
	router?: AppRouter;
}

/** A memory router at `/` with one catch-all route and no screens: enough for
 *  a listener to navigate, and for the test to read where it went. */
export function makeTestRouter(): AppRouter {
	return createMemoryRouter([{ path: '*' }]);
}

export function makeTestHarness(listeners: Listener[] = [], options: TestHarnessOptions = {}): TestHarness {
	const router = options.router ?? makeTestRouter();
	const extra: ListenerExtra = { router };
	const listenerMiddleware = createListenerMiddleware({ extra });
	const startListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch, ListenerExtra>();
	for (const entry of listeners) {
		registerListener(startListening, entry);
	}

	const dispatched: UnknownAction[] = [];
	const loggingMiddleware: Middleware = () => (next) => (action) => {
		if (isAction(action)) {
			dispatched.push(action);
		}
		return next(action);
	};

	const store = configureStore({
		reducer,
		preloadedState: options.preloadedState,
		middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware, loggingMiddleware),
	});
	return { store, dispatched, router };
}

/** A `Location` for a `setLocation` payload: `setLocation({ location: loc('/summary') })`, or `loc('/demos', '?q=red')`. */
export function loc(pathname: string, search = ''): Location {
	return { pathname, search, hash: '', state: null, key: 'default' };
}

/** Convenience: pluck just the action types from a dispatched list. */
export function actionTypes(harness: TestHarness): string[] {
	return harness.dispatched.map((entry) => entry.type);
}
