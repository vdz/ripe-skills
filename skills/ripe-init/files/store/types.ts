import type { ListenerEffectAPI, UnknownAction } from '@reduxjs/toolkit';
import type { AppRouter } from '@/router/types';
import type { RootState, AppDispatch } from './store';

export const LOADING_STATES = {
	idle: 'idle',
	loading: 'loading',
	loaded: 'loaded',
	error: 'error',
} as const;

export type LoadingState = typeof LOADING_STATES[keyof typeof LOADING_STATES];

/**
 * Any RTK action creator, whatever its payload shape.
 *
 * `any[]` is deliberate: creators have arbitrary parameter shapes (no-payload,
 * single payload, multi-arg). `unknown[]` would break contravariance — a typed
 * creator like `ActionCreatorWithPayload<P>` would not be assignable, because
 * the parameter must accept the narrower `P`, not just `unknown`.
 *
 * `match` is a type predicate, as every RTK creator's is: that is what lets the
 * registry hand the creator to `startListening` without a cast.
 */
type AnyActionCreator = { type: string; match: (action: unknown) => action is UnknownAction } & ((
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	...args: any[]
) => UnknownAction);

/** What every listener is handed beyond the store: the app's router, for the
 *  redirects that follow a listener's own logic. Handed in when the store is
 *  made, so a listener never waits on a component to supply it. */
export interface ListenerExtra {
	/** The router the app renders. `router.navigate(...)` moves the address. */
	router: AppRouter;
}

/** The side effect a listener runs. Receives the matched action and the
 *  listener API (dispatch, getState, delay, cancelActiveListeners…, and
 *  `extra.router`), typed to this app's store so no effect has to widen or
 *  narrow what it is handed. */
export type ListenerEffect = (
	action: UnknownAction,
	listenerApi: ListenerEffectAPI<RootState, AppDispatch, ListenerExtra>,
) => void | Promise<void>;

/** A listener that fires on one action creator. */
export interface ActionListener {
	/** Fire the effect when this action is dispatched. To match several actions,
	 *  use a `MatcherListener` with `isAnyOf(a, b, …)`. */
	actionCreator: AnyActionCreator;
	/** The side effect to run. May be async. */
	effect: ListenerEffect;
}

/** A listener that fires when a predicate matches the action. */
export interface MatcherListener {
	/** Fire when this predicate matches (e.g. `isAnyOf(actionA, actionB)`). A type
	 *  predicate, like `isAnyOf` and every creator's `match`, so RTK's matcher
	 *  overload accepts it as is. */
	matcher: (action: unknown) => action is UnknownAction;
	/** The side effect to run. May be async. */
	effect: ListenerEffect;
}

/** Per-branch listener entry: exactly one trigger, an action creator or a
 *  matcher. A union rather than two optional fields, so an entry with neither
 *  trigger (or both) is a type error and the registry can hand each shape to
 *  RTK's matching `startListening` overload without a cast. */
export type Listener = ActionListener | MatcherListener;
