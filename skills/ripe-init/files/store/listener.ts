import { createListenerMiddleware } from '@reduxjs/toolkit';
import type { ListenerErrorHandler, TypedStartListening } from '@reduxjs/toolkit';
import { reportError } from '@/shared/api/monitoring';
import type { RootState, AppDispatch } from './store';
import type { Listener, ListenerExtra } from './types';
import { listener as appListener } from './app/app.listener';
import { listener as monitoringListener } from './monitoring/monitoring.listener';

// One array per store branch that owns listeners. A branch is not live until its
// listener array appears here AND its reducer appears in store.ts (a listener-only
// branch, like monitoring, has no reducer).
// Order matters once: when listener A must run before listener B on the same action, say why here.
const listeners: Listener[][] = [appListener, monitoringListener];

/** `startListening` bound to this app's state, dispatch and listener extra. */
export type AppStartListening = TypedStartListening<RootState, AppDispatch, ListenerExtra>;

/** Register one entry. RTK's `startListening` is overloaded per trigger shape
 *  (`actionCreator` or `matcher`), so the union is narrowed here and each shape
 *  goes to its own overload — typed end to end, no cast. */
function registerListener(startListening: AppStartListening, entry: Listener): void {
	if ('actionCreator' in entry) {
		startListening({ actionCreator: entry.actionCreator, effect: entry.effect });
	} else {
		startListening({ matcher: entry.matcher, effect: entry.effect });
	}
}

/** The listener middleware's `onError`: a throw no listener caught, reported once, with its
 *  stack. RTK hands it only where the throw was raised (`effect`, `predicate`, `fork`), never
 *  the action, so the stack is what names the listener. A cancelled listener's TaskAbortError
 *  never reaches it. */
const reportUncaught: ListenerErrorHandler = (error, { raisedBy }) => reportError('store/listener', error, { raisedBy });

/** A fresh RTK listener middleware with `extra`, the app's `onError` and `entries` registered.
 *  The app and the test harness both build theirs here, so a test runs the production
 *  middleware, `onError` included. */
export function makeListenerMiddleware(extra: ListenerExtra, entries: Listener[]) {
	const listenerMiddleware = createListenerMiddleware({ extra, onError: reportUncaught });
	const startListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch, ListenerExtra>();
	for (const entry of entries) {
		registerListener(startListening, entry);
	}
	return listenerMiddleware;
}

/** Every branch's listeners on a fresh middleware, for `configureStore`. Fresh per call, so
 *  each store built by `makeStore` gets its own registrations rather than a shared, growing set. */
export function initAppListeners(extra: ListenerExtra) {
	return makeListenerMiddleware(extra, listeners.flat());
}
