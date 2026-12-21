import { createMemoryRouter } from 'react-router-dom';
import type { AppRouter } from '@/router/types';
import { setLocation } from '@/store/router/router.actions';
import type { RootState } from '@/store';
import type { Listener } from '@/store/types';
import { makeTestHarness } from './makeTestHarness';
import type { TestHarness } from './makeTestHarness';
import { settle } from './settle';

/** One entry of the history a test starts with: an address, or an address with the record its entry carries. */
export type HistoryEntry = string | { pathname: string; state: unknown };

export interface JourneyHarnessOptions {
	/** The history the router starts with. The last entry is the current one. Default: `['/home', '/devices']`. */
	entries?: HistoryEntry[];
	/** State to start from, for a flow that is already running. */
	preloadedState?: Partial<RootState>;
	/** `browser`: Back and Forward land one task later, as a browser's do. `memory` (the default): they land at once. */
	history?: 'memory' | 'browser';
	/** Report every location the router reaches as a `setLocation`, the way `App.tsx` does. Default: true. */
	bridge?: boolean;
}

export interface JourneyHarness extends TestHarness {
	/** A link inside the app: push `pathname`, then wait for the listeners. */
	go: (pathname: string) => Promise<void>;
	/** The browser's Back, or with `back(1)` its Forward, then wait for the listeners. */
	back: (delta?: number) => Promise<void>;
	/** Dispatch one action, then wait for the listeners. */
	send: (action: Parameters<TestHarness['store']['dispatch']>[0]) => Promise<void>;
	/** Report the address the router starts on, as the app does when it loads, then wait for the listeners. */
	load: () => Promise<void>;
	/** The pathname the router is on. */
	at: () => string;
	/** The key of the history entry the router is on. The same key twice: the same entry, not a second copy of the page. */
	key: () => string;
	/** Every address the bridge reported, in order. */
	reported: () => string[];
}

/** A memory router whose Back and Forward land in a later task and whose `navigate(-n)` returns before they land. */
function browserLikeRouter(entries: HistoryEntry[]): AppRouter {
	const router = createMemoryRouter([{ path: '*' }], { initialEntries: entries, initialIndex: entries.length - 1 });
	const navigate = router.navigate.bind(router);
	const delayed: AppRouter['navigate'] = (to: Parameters<AppRouter['navigate']>[0] | number, options?: Parameters<AppRouter['navigate']>[1]) => {
		if (typeof to !== 'number') return navigate(to, options);
		setTimeout(() => void navigate(to), 0);
		return Promise.resolve();
	};
	router.navigate = delayed;
	return router;
}

/** A test harness for a journey with addresses: a router with a history, and the bridge that reports where it goes. */
export function makeJourneyHarness(listeners: Listener[], options: JourneyHarnessOptions = {}): JourneyHarness {
	const { entries = ['/home', '/devices'], preloadedState, history = 'memory', bridge = true } = options;
	const router = history === 'browser'
		? browserLikeRouter(entries)
		: createMemoryRouter([{ path: '*' }], { initialEntries: entries, initialIndex: entries.length - 1 });
	const harness = makeTestHarness(listeners, { router, preloadedState });
	if (bridge) {
		let last = router.state.location.key;
		router.subscribe(({ location }) => {
			if (location.key === last) return;
			last = location.key;
			harness.store.dispatch(setLocation({ location }));
		});
	}
	return {
		...harness,
		go: async (pathname) => {
			await router.navigate(pathname);
			await settle();
		},
		back: async (delta = -1) => {
			await router.navigate(delta);
			await settle();
		},
		send: async (action) => {
			harness.store.dispatch(action);
			await settle();
		},
		load: async () => {
			harness.store.dispatch(setLocation({ location: router.state.location }));
			await settle();
		},
		at: () => router.state.location.pathname,
		key: () => router.state.location.key,
		reported: () => harness.dispatched.filter(setLocation.match).map((action) => action.payload.location.pathname),
	};
}
