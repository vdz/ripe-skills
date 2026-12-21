import { createListenerMiddleware } from '@reduxjs/toolkit';
import type { TypedStartListening } from '@reduxjs/toolkit';
import type { RootState, AppDispatch } from './store';
import type { Listener, ListenerExtra } from './types';
import { listener as appListener } from './app/app.listener';
import { listener as captureAddressListener } from './capture/capture.address.listener';
import { listener as captureListener } from './capture/capture.listener';
import { listener as cleanupListener } from './cleanup/cleanup.listener';
import { listener as clockListener } from './clock/clock.listener';
import { listener as devicesListener } from './devices/devices.listener';
import { listener as flowsListener } from './flows/flows.listener';
import { listener as monitoringFlowsListener } from './monitoring/monitoring.flows.listener';
import { listener as monitoringListener } from './monitoring/monitoring.listener';
import { listener as troubleshootAddressListener } from './troubleshoot/troubleshoot.address.listener';
import { listener as troubleshootListener } from './troubleshoot/troubleshoot.listener';
import { listener as uiListener } from './ui/ui.listener';

// One array per store branch that owns listeners. A branch is not live until its
// listener array appears here AND its reducer appears in store.ts (a listener-only
// branch, like monitoring, has no reducer).
// Order matters once: the address listeners of the routed journeys come last, so each one reads
// the flow after every brain has decided.
const listeners: Listener[][] = [
	appListener,
	monitoringListener,
	monitoringFlowsListener,
	flowsListener,
	troubleshootListener,
	cleanupListener,
	clockListener,
	devicesListener,
	uiListener,
	captureListener,
	troubleshootAddressListener,
	captureAddressListener,
];

/** `startListening` bound to this app's state, dispatch and listener extra. */
export type AppStartListening = TypedStartListening<RootState, AppDispatch, ListenerExtra>;

/** Register one entry. RTK's `startListening` is overloaded per trigger shape
 *  (`actionCreator` or `matcher`), so the union is narrowed here and each shape
 *  goes to its own overload — typed end to end, no cast. Shared with the test
 *  harness so a test registers a listener exactly the way the app does. */
export function registerListener(startListening: AppStartListening, entry: Listener): void {
	if ('actionCreator' in entry) {
		startListening({ actionCreator: entry.actionCreator, effect: entry.effect });
	} else {
		startListening({ matcher: entry.matcher, effect: entry.effect });
	}
}

/** Registers every branch's `Listener[]` with a fresh RTK listener middleware,
 *  each handed `extra`, and returns it for `configureStore`. Fresh per call, so
 *  each store built by `makeStore` gets its own registrations rather than a
 *  shared, growing set. */
export function initAppListeners(extra: ListenerExtra) {
	const listenerMiddleware = createListenerMiddleware({ extra });
	const startAppListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch, ListenerExtra>();

	for (const group of listeners) {
		for (const entry of group) {
			registerListener(startAppListening, entry);
		}
	}
	return listenerMiddleware;
}
