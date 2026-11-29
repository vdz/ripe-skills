# Listener Patterns Reference

## When to read this
- Writing a listener for a new action
- Picking a pattern (matcher, debounce, cross-branch, hydration)
- Debugging "why isn't my data loading before the page renders?"
- Adding error handling to an existing listener (and reporting the failure — see [SKILL.md → Reporting failures](SKILL.md#reporting-failures))

## Contents
- Listener file structure
- Pattern 1: Single action (most common)
- Pattern 2: Multiple actions (matcher)
- Pattern 3: Predicate-based
- Pattern 4: Cancel previous (search/debounce)
- Pattern 5: Preemptive hydration via `setLocation`
- Pattern 6: Two-listener intent chain (decide + execute)
- Pattern 7: Listener concurrency
- Pattern 8: Concurrent-action guards
- Pattern 9: The confirm window (a platform one-liner is still api + listener)
- Pattern 10: One clock listener ticks every clock
- Pattern 11: The liveness key (attempt + generation)
- Pattern 12: The watchdog over unclocked time
- Pattern 13: The release backstop
- Error handling (report, then dispatch)
- Reading state inside listeners
- Chaining actions
- Common mistakes

## Listener File Structure

Each feature exports a `Listener[]` array from `[feature].listener.ts`:

```typescript
// store/service/service.listener.ts
import type { Listener } from "@/store/types";
import { fetchServiceQueue, fetchServiceQueueSuccess, fetchServiceQueueFailure } from "./service.actions";
import { fetchServiceRequests } from "./api/fetchServiceRequests";
import { reportError } from "@/shared/api/monitoring";

export const listener: Listener[] = [
	{
		actionCreator: fetchServiceQueue,
		effect: async (_, { dispatch, getState }) => {
			const shopId = getState().shop.id;
			try {
				const requests = await fetchServiceRequests(shopId);
				dispatch(fetchServiceQueueSuccess(requests));
			} catch (err) {
				reportError("service/fetchServiceQueue", err);
				dispatch(fetchServiceQueueFailure({ error: "Failed to fetch" }));
			}
		},
	},
];
```

All listener arrays are registered centrally in `store/listener.ts`: `initAppListeners(extra)` walks them and hands each entry to `registerListener(startListening, entry)` — the same function the test harness uses, so a listener runs identically in the app and under test. `Listener` is the discriminated union from `store/types.ts` (see [SKILL.md → The `Listener` Union](SKILL.md#the-listener-union)); an entry is either `{ actionCreator, effect }` or `{ matcher, effect }`, never both, never neither.

**Narrowing the payload.** `effect` receives `UnknownAction`. Read the payload only after the creator's own guard, which is the RTK way and needs no cast:

```typescript
{
	actionCreator: checkStarted,
	effect: async (action, api) => {
		if (!checkStarted.match(action)) return;   // from here `action.payload` is CheckRefPayload
		const { id } = action.payload;
		// …
	},
},
```

The example above destructures `{ dispatch, getState }` for brevity; a listener that calls more than two members of the api takes it whole as `api` and reads `api.dispatch`, `api.getState()`, `api.delay()`, `api.signal`, `api.cancelActiveListeners()`, `api.extra.router` (the app's router, for a redirect — see [building-ripe-routing → navigation.md](../building-ripe-routing/navigation.md#programmatic-navigation-from-listeners)). `getState()` returns `RootState` — no cast.

## Service Modules

Service modules (a native bridge, a storage driver, an SDK, the clipboard API, an OS integration) keep their own internals, which Ripe does not rewrite. A storage driver can use callbacks, a native bridge can chain promises, an SDK can have its own internal state machine. The branch reaches one through its `api/` front (see [api.md → Thin Fronts](api.md#thin-fronts-over-libmodules)), and the listener calls that front. Ripe applies at the **app boundary**: the listener decides, the api function performs the side effect, and the result comes back as a dispatch.

```typescript
// store/storage/storage.listener.ts — listener calling an api front over an async persistence module
import { reportFailure } from '@/shared/api/monitoring';
import { writeSettings } from './api/storage';

{
	actionCreator: persistSettings,
	effect: async (action, { dispatch }) => {
		// A storage front resolves a result and does not throw (api.md → Honest Results, Not Exceptions)
		const result = await writeSettings(action.payload.settings);
		if (result.ok) {
			dispatch(persistSettingsSuccess());
			return;
		}
		reportFailure('storage/persistSettings', result.reason);
		dispatch(persistSettingsFailure({ reason: result.reason }));
	},
},
```

The storage module's internals (promise chains, key validation, IndexedDB transactions) stay inside it. We don't refactor it to dispatch actions; `api/storage.ts` fronts it. The rule for the listener: one entry per intent, error handling at the boundary, no leakage of module-internal state into the store.

**How to recognise a service module** (vs an app concern that should be a listener): you didn't write it AND you wouldn't write it. Standard library, OS API, framework module, npm package's public surface — service module. Your own `apiClient.ts` that you wrote two days ago — that's an app concern; its logic belongs in listeners.

## Pattern 1: Single Action (Most Common)

```typescript
{
	actionCreator: userLoggedIn,
	effect: async (action, { dispatch }) => {
		const profile = await fetchUserProfile(action.payload.userId);
		dispatch(userProfileLoaded(profile));
	},
},
```

## Pattern 2: Multiple Actions (Matcher)

```typescript
import { isAnyOf } from "@reduxjs/toolkit";

{
	matcher: isAnyOf(userLoggedIn, userLoggedOut, tokenExpired),
	effect: async (_, { dispatch }) => {
		dispatch(syncAuthState());
		dispatch(checkNotifications());
	},
},
```

## Pattern 3: Predicate-Based

A hand-written matcher is a **type predicate** — `(action: unknown) => action is UnknownAction` — because that is what the `MatcherListener` shape declares and what RTK reads. To read a field the predicate has proved, narrow with the same predicate inside the effect; never `action.payload as {...}`:

```typescript
import { isAction } from "@reduxjs/toolkit";
import type { UnknownAction } from "@reduxjs/toolkit";

interface FailureAction extends UnknownAction {
	/** What went wrong, already a message. */
	payload: { error: string };
}

function isFailure(action: unknown): action is FailureAction {
	return isAction(action) && action.type.endsWith("/failure")
		&& "payload" in action && typeof action.payload === "object" && action.payload !== null
		&& "error" in action.payload && typeof action.payload.error === "string";
}

{
	matcher: isFailure,
	effect: (action, { dispatch }) => {
		if (!isFailure(action)) return;
		dispatch(showErrorToast({ message: action.payload.error }));
	},
},
```

`isAnyOf(a, b, c)` from RTK is already such a predicate, and each creator's `.match` narrows to its own payload inside the effect — see Pattern 10.

## Pattern 4: Cancel Previous (Search/Debounce)

```typescript
{
	actionCreator: searchQueryChanged,
	effect: async (action, { cancelActiveListeners, dispatch, delay }) => {
		cancelActiveListeners();
		await delay(300); // debounce
		const results = await searchApi(action.payload.query);
		dispatch(searchResultsLoaded({ results }));
	},
},
```

**Semantics:**
- `cancelActiveListeners()` cancels in-flight runs of **the same listener entry** only — not other listeners reacting to the same action.
- `delay(N)` is RTK's cancellation-aware sleep. If the listener is cancelled mid-delay, the effect stops silently (no thrown exception). Anything after `await delay` is skipped.
- For matchers that catch high-frequency actions selectively, gate the debounce: `if (setSearch.match(action)) { cancelActiveListeners(); await delay(150); }`.
- Prefer this over `setTimeout` — `delay` integrates with RTK's cancellation lifecycle and avoids stale closures.

### Natural use cases (rare but specific)

The `cancelActiveListeners + delay` debounce pattern is right for a narrow set of situations. Don't reach for it by default — most listeners are single-shot.

**Per-keystroke text input → URL sync.** The user types in a search box wired to a URL query param. Without debouncing, every keystroke creates a browser history entry. With `cancelActiveListeners + delay(150)`, only the final keystroke's listener completes and writes the URL.

```typescript
{
	actionCreator: setSearch,
	effect: async (action, { cancelActiveListeners, delay, extra }) => {
		cancelActiveListeners();
		await delay(150);
		await extra.router.navigate({ search: `?q=${encodeURIComponent(action.payload.query)}` });
	},
},
```

**Scroll position → list re-page.** A virtualised list dispatches `scrollPositionChanged` per scroll tick. The next-page fetch only needs to fire when the scroll *settles* — debounce 200ms.

**Auto-save drafts.** The user is typing; persist every few seconds, not every keystroke. Listen for `draftFieldEdited`, cancel any pending save, delay 2000ms, dispatch `saveDraft`.

**When NOT to use it:**
- Single-shot API calls (fetch on route enter) — no concurrency to cancel.
- Idempotent dispatches — if the effect is the same regardless of how many times it fires, debouncing is overhead.
- Concurrent guards — that's [Pattern 8](#pattern-8-concurrent-action-guards), not this.

## Pattern 5: Preemptive Hydration via `setLocation`

The app should fetch and populate state **before** (or alongside) the components that depend on it. Listeners react to early signals — app init, authentication, route changes, parent-data-loaded actions — **never** to component mount. If a component has to ask for its own data, that's a missing listener.

The canonical signal is a `setLocation` action, dispatched from the root `App` component whenever the route changes. This is the **one legitimate `useEffect` at the app boundary** — it bridges React Router into the Redux world so all listeners can react to navigation.

The payload carries the **full `Location` object**, not just `pathname` — listeners need `search`, `hash`, and `state` too. Read the path off it with `action.payload.location.pathname`. Canonical definition: [building-ripe-routing/setup.md](../building-ripe-routing/setup.md).

```typescript
// App.tsx — the single place that connects routing to the store
function App() {
	const location = useLocation();
	const dispatch = useAppDispatch();

	useEffect(() => {
		dispatch(setLocation({ location }));
	}, [location, dispatch]);

	return <Outlet />;
}
```

A page-owning branch then listens for the route it cares about and hydrates:

```typescript
// store/products/products.listener.ts
{
	actionCreator: setLocation,
	effect: async (action, { dispatch }) => {
		if (matchPath('/products', action.payload.location.pathname)) {
			const payload = await fetchProductsApi();
			dispatch(fetchProductsSuccess(payload));
		}
	},
},
```

By the time `<ProductsPage />` mounts, `state.products.items` is populated — the component just renders.

### Anti-pattern: component fetches its own data

```typescript
// ❌ Wrong — component is orchestrating data loading
function ProductsPage() {
	const dispatch = useAppDispatch();
	useEffect(() => {
		dispatch(fetchProducts());
	}, []);
	// ...
}
```

The component now owns "decide when to fetch" *and* "render the result". That coupling spreads — every page repeats it, every test mocks it, every refactor risks it.

The fix is always: move the trigger out of the component into a listener that reacts to a higher-level signal (route change, auth event, app init).

## Pattern 6: Two-Listener Intent Chain

When the response to an action requires (a) a conditional decision based on state, and (b) a side effect that follows that decision, split across two listeners. Listener A reads state and dispatches an intent action. Listener B executes the side effect.

```typescript
// store/current/current.listener.ts
// Listener A — decision: should we fetch?
{
	actionCreator: selectDemo,
	effect: async (action, { dispatch, getState }) => {
		const { shorthand } = action.payload;
		if (getState().demos.byId[shorthand]) return;        // cache hit
		dispatch(fetchDemoById({ shorthand }));              // cache miss — emit intent
	},
},

// store/demos/demos.listener.ts
// Listener B — execution: fetch the demo
{
	actionCreator: fetchDemoById,
	effect: async (action, { dispatch }) => {
		try {
			const demo = await getDemoById(action.payload.shorthand);
			dispatch(fetchDemoByIdSuccess({ demo }));
		} catch (err) {
			reportError('demos/fetchDemoById', err);
			dispatch(fetchDemoByIdFailure({
				shorthand: action.payload.shorthand,
				error: err instanceof Error ? err.message : 'fetch failed',
			}));
		}
	},
},
```

Key points:
- **Listener A is the decision listener.** Reads state, decides whether to proceed. No side effects, no API calls.
- **Listener B is the execution listener.** Runs the side effect unconditionally — by the time it fires, the decision has already been made.
- **The intent action (`fetchDemoById`)** often has no reducer case — it's a pure signal between listeners. Its success/failure actions hit reducers.
- **No `await` between them.** Listener A returns; Listener B fires on the same tick from the dispatched intent action — see Pattern 7 (concurrency).
- **Cross-branch placement.** Listeners can live in different branches following the standard cross-branch rule (the listener lives with the branch the effect *produces* data for).

Use this pattern whenever the natural sentence is "if X, then do Y". The intent action is the period in the middle.

## Pattern 7: Listener Concurrency

RTK runs **all** listeners that match an action **concurrently**, in undefined order. Cross-listener chains (Listener A dispatches `X`; Listener B reacts to `X`) work automatically as long as both listeners are registered with the same `listenerMiddleware`.

```typescript
// store/router/router.listener.ts — bridge
{
	actionCreator: setLocation,
	effect: async (action, { dispatch }) => {
		const m = matchPath('/:shorthand', action.payload.location.pathname);
		if (m) {
			dispatch(selectDemo({ shorthand: m.params.shorthand! })); // fires demos.listener on the same tick
		}
	},
},

// store/demos/demos.listener.ts
{
	actionCreator: selectDemo,
	effect: async (action, { dispatch, getState }) => {
		if (getState().demos.byId[action.payload.shorthand]) return;
		dispatch(fetchDemoById({ shorthand: action.payload.shorthand }));
	},
},
```

You do **not** need:
- registration-order tricks
- explicit `await dispatch(...)`
- a "central orchestrator" listener

The chain fires automatically. Add no artificial sequencing.

**The exception** — if Listener A reads state that Listener B will write, and A's logic depends on B finishing first, redesign: have Listener B dispatch a second intent action once done, and have A's downstream work react to that. Don't reach for `await`.

## Pattern 8: Concurrent-Action Guards

For actions that initiate a long-running pipeline (uploads, imports, batch operations), guard against concurrent runs by reading current state and — if a run is in flight — dispatching a rejection action instead.

```typescript
{
	actionCreator: startUpload,
	effect: async (action, { dispatch, getState }) => {
		if (!startUpload.match(action)) return;
		const existing = getState().upload;
		const active = existing.status === 'manifesting'
			|| existing.status === 'uploading'
			|| existing.status === 'committing';
		if (active) {
			dispatch(uploadRejected({ reason: 'concurrent' }));
			dispatch(pushToast({
				toast: { id: toastId(), kind: 'warn',
				         message: 'An upload is already in progress.' }
			}));
			return;
		}
		if (existing.status === 'done' || existing.status === 'error') {
			dispatch(resetUpload());   // clear stale state before starting fresh
		}
		// ...proceed with the pipeline...
	},
},
```

Key points:
- **The rejected action carries a reason** — `UploadRejectedPayload { reason: 'concurrent' | 'over-quota' | 'unauthorized' }`. New reasons land as new payload values, not new actions.
- **The reducer is a no-op for the rejection action** — state already conveys "active" via `status`; the rejection exists for devtools / analytics / toast, not for state shape.
- **The toast is the listener's job.** The component dispatched once (`startUpload`); the listener decides BOTH the rejection AND the user-visible feedback. Don't make the component compute "is one running?" — that's a state decision and components are passive.
- **Stale state reset is part of the same effect** — if the previous run is `done` or `error`, dispatch `resetUpload` first so the new run starts from idle, not from a stuck terminal state.

This shape generalises to anything with phases — imports, batch deletes, exports.

## Pattern 9: The Confirm Window

A platform call that a component could make in one line — copy a code to the clipboard, send an SMS — is still an api function run by a listener, because the moment it needs a "Copied ✓" that reverts, the component would also own a timer. The listener shape is always the same five beats: **cancel the previous run → call the api → drop a late outcome → land the outcome → hold the confirmation, then clear it.**

```typescript
// store/tradein/tradein.listener.ts (excerpt)
/** How long the "Copied" confirmation shows before reverting, in ms. */
export const COPY_CONFIRM_MS = 1500;

{
	actionCreator: codeCopyRequested,
	effect: async (action, api) => {
		if (!codeCopyRequested.match(action)) return;
		api.cancelActiveListeners();                              // a second tap restarts the window
		const written = await writeToClipboard(action.payload.code);   // store/tradein/api/clipboard.ts
		if (api.signal.aborted) return;                           // an earlier tap's late outcome: dropped
		if (!written) {
			api.dispatch(codeCopyFailed());                       // a refused write shows an error, not a checkmark
			return;
		}
		api.dispatch(codeCopied());
		await api.delay(COPY_CONFIRM_MS);
		api.dispatch(codeCopyConfirmationCleared());
	},
},
```

The reducer holds a `copyStatus: "idle" | "copied" | "failed"`; the button renders it. Nothing in the component knows about time. A second tap inside the window cancels the first run's pending clear, so the window restarts instead of being cut short.

## Pattern 10: One Clock Listener Ticks Every Clock

A countdown a component shows is store state — `CheckClock { durationMs, remainingMs, state, run }` on the check — and **one** listener ticks every running clock. Each arming or resumption starts one loop; the loop re-reads the clock before every tick and leaves the moment it is no longer the loop that should be ticking. `run` is the supersession token: a re-arming bumps it, so a loop from an earlier arming sees the mismatch and returns. No timer handles, nothing to clear.

```typescript
// store/diagnostics/listeners/clock.listener.ts
import { isAnyOf } from "@reduxjs/toolkit";
import type { Listener } from "@/store/types";
import { clockStarted, clockResumed, clockTicked, clockElapsed } from "../diagnostics.actions";
import { selectClock } from "../diagnostics.selectors";
import { CLOCK_TICK_MS } from "../types";

export const listener: Listener[] = [
	{
		matcher: isAnyOf(clockStarted, clockResumed),
		effect: async (action, api) => {
			if (!clockStarted.match(action) && !clockResumed.match(action)) return;
			const { id } = action.payload;
			const armed = selectClock(api.getState(), id);
			if (!armed || armed.state !== "running") return;
			const { run } = armed;

			for (;;) {
				await api.delay(CLOCK_TICK_MS);
				const clock = selectClock(api.getState(), id);
				if (!clock || clock.run !== run || clock.state !== "running") return;
				api.dispatch(clockTicked({ id }));
				if (selectClock(api.getState(), id)?.remainingMs === 0) {
					api.dispatch(clockElapsed({ id }));
					return;
				}
			}
		},
	},
];
```

What elapsing *means* is not decided here: the camera listener fails its check on `clockElapsed`, the touchscreen's offers a second chance, the journey listener arms the shared timeout (Pattern 12). The component selects `remainingMs` and draws a ring.

## Pattern 11: The Liveness Key (Attempt + Generation)

A listener run that spans several awaits — open the camera, wait for the picture to settle, read frames until a verdict — may be superseded before any of them resolves: the customer leaves the step (the check is cancelled), re-enters it (a fresh `checkStarted`), or retries (`attempt` moves on). After **every** await the run asks whether it still speaks for the check, and if not it returns — **without releasing shared hardware**, because the live run now owns it.

The key has two parts. `attempt` is store state the reducer bumps on retry. The **cycle** is a module-level per-id counter the listener bumps on every start, because two starts of the same attempt (a re-entry) are indistinguishable in the store:

```typescript
// store/diagnostics/listeners/damage.listener.ts (excerpt)
type EffectApi = ListenerEffectAPI<RootState, AppDispatch>;

const cycles = new Map<string, number>();
function beginCycle(id: string): number {
	const next = (cycles.get(id) ?? 0) + 1;
	cycles.set(id, next);
	return next;
}
function currentCycle(id: string): number {
	return cycles.get(id) ?? 0;
}

/** What a cycle was started for; the liveness check compares the check against it. */
interface CycleKey {
	/** The attempt the cycle runs; a retry moves it on. */
	attempt: number;
	/** The cycle's number from `beginCycle`; any later start moves it on. */
	cycle: number;
}

/** Whether a cycle still speaks for the check: the check running, no retry has
 *  moved the attempt on, and no later start has begun a newer cycle. */
function isLive(api: EffectApi, id: string, key: CycleKey): boolean {
	if (api.signal.aborted) return false;
	const check = selectCheck(api.getState(), id);
	return check?.status === "running" && check.attempt === key.attempt && currentCycle(id) === key.cycle;
}

async function runCycle(api: EffectApi, id: string, params: DamageCheckParams, key: CycleKey): Promise<void> {
	const opened = await openCamera(id, constraintsFor(params));
	if (!isLive(api, id, key)) return;          // stale: the live run owns the camera now
	if (!opened) {
		api.dispatch(checkConcluded({ id, verdict: "fail", payload: { reason: "unavailable" } }));
		return;
	}
	// … each further await is followed by the same line
}
```

A check with a single await between start and verdict needs only `api.signal.aborted` plus a status read; add the attempt when the check can be retried, and the cycle when it can be re-entered. Never guess at "it has probably finished by now" — read the key.

## Pattern 12: The Watchdog Over Unclocked Time

A journey-wide timeout ("a check that does not answer within N seconds ends on its own") covers exactly the time a check is running **without a clock of its own running** — a camera that will not open, a mirror never found, a standing offer. It is armed at every moment unclocked time may begin or end, and it re-checks the condition after the delay, because the state that armed it may have moved on:

```typescript
// store/assessment/assessment.listener.ts (excerpt)
const isSharedTimeoutTrigger = isAnyOf(checkStarted, checkRetried, clockStarted, clockResumed, clockPaused, clockElapsed);

/** Whether a check is running with no clock of its own running. */
function isUnclocked(check: CheckState | undefined): boolean {
	return check?.status === "running" && check.clock.state !== "running";
}

{
	matcher: isSharedTimeoutTrigger,
	effect: async (action, api) => {
		if (!isSharedTimeoutTrigger(action)) return;
		const { id } = action.payload;
		if (!isInteractiveCheck(id)) return;
		api.cancelActiveListeners();                         // one deadline at a time
		if (!isUnclocked(selectCheck(api.getState(), id))) return;

		await api.delay(selectSharedTimeoutMs(api.getState()));
		if (!isUnclocked(selectCheck(api.getState(), id))) return;
		api.dispatch(checkConcluded({ id, verdict: "timeout" }));
	},
},
```

A retry is a trigger because it idles the clock and starts a fresh attempt: the window is keyed on the attempt, so the retried attempt gets its own rather than what was left of the first one's. The verdict is a first-class `"timeout"`, and no host component draws a sheet over the running check to announce it — every check shows its own clock, and the shared one concludes silently.

## Pattern 13: The Release Backstop

Whatever a check holds — a camera, a key-press emitter, a captured frame — is released when the check ends, *however* it ends. The check's own listener releases on its happy path (the camera must be closed **before** the check concludes, or the next check cannot open it). A second, tiny listener is the backstop for the paths that listener never sees — a skip from the screen, a manual fail, a cancel, a restart. Closing what is already closed is a no-op, so both may run:

```typescript
// store/diagnostics/listeners/hardwareClose.listener.ts
import { isAnyOf } from "@reduxjs/toolkit";
import type { Listener } from "@/store/types";
import { reassessDevice, restartAssessment } from "@/store/assessment/assessment.actions";
import { checkCancelled, checkConcluded } from "../diagnostics.actions";
import { ALL_CHECKS } from "../types";
import { closeCamera } from "../api/camera";
import { stopListeningForKeyPresses } from "../api/hid";
import { releaseCapturedFrame } from "../api/damageVision";

export const listener: Listener[] = [
	{
		matcher: isAnyOf(checkCancelled, checkConcluded, restartAssessment, reassessDevice),
		effect: (action) => {
			if (checkCancelled.match(action) || checkConcluded.match(action)) {
				release(action.payload.id);
				return;
			}
			for (const id of ALL_CHECKS) release(id);
		},
	},
];

/** Let go of everything a check might hold. Each release is a no-op for a check that holds nothing. */
function release(id: string): void {
	closeCamera(id);
	stopListeningForKeyPresses(id);
	releaseCapturedFrame(id);
}
```

Register it **ahead of** the listener that moves the cursor, and say why in a comment on the root array: the camera has to be closed before the next step opens its own. This is the one place registration order is load-bearing.

## Optimistic Updates with Rollback

For user-initiated entity edits where you want the UI to reflect the new value immediately (before the server answers), Ripe uses a three-case pattern on a single action trio. No separate "optimistic" action.

> **Roll back, or keep the write?** That is the owner's choice per feature: a failed edit either restores the old value (the full pattern) or keeps the optimistic value (the shortened pattern). Ask when someone is there to answer; unattended, roll back and log the choice as an open owner question. Either way the failure is reported and a failure action is dispatched: only the restore is optional.

### Full pattern (with rollback)

```typescript
// demos.reducer.ts
.addCase(updateDemo, (state, action) => {
	// (1) Write optimistically. The `if (existing)` is a data-invariant guard
	//     (cardinal rule #2 permits guards; bans business decisions).
	state.error = null;
	const { shorthand, patch } = action.payload;
	const existing = state.byId[shorthand];
	if (existing) state.byId[shorthand] = { ...existing, ...patch };
})
.addCase(updateDemoSuccess, (state, action) => {
	// (2) Server answered — replace with the server-fresh record.
	state.byId[action.payload.demo.shorthand] = action.payload.demo;
})
.addCase(updateDemoFailure, (state, action) => {
	// (3) Rollback — failure carries the pre-action original, or null when the
	//     listener found the entry changed again and there is nothing to restore.
	state.error = action.payload.error;
	if (action.payload.original) {
		state.byId[action.payload.original.shorthand] = action.payload.original;
	}
})

// demos.listener.ts — captures the original via getOriginalState, and checks
// in the listener, before dispatching, that the entry is still the one it wrote
{
	actionCreator: updateDemo,
	effect: async (action, { dispatch, getState, getOriginalState }) => {
		if (!updateDemo.match(action)) return;
		const { shorthand } = action.payload;
		const original = getOriginalState().demos.byId[shorthand] ?? null;
		const written = getState().demos.byId[shorthand]; // what the reducer just wrote
		try {
			const result = await updateDemoApi(action.payload);
			dispatch(updateDemoSuccess(result));
		} catch (err) {
			reportError('demos/updateDemo', err);
			// A later edit or a removal replaced the entry: keep what is there now.
			const untouched = getState().demos.byId[shorthand] === written;
			dispatch(updateDemoFailure({
				error: errorMessage(err, 'Failed to update demo'),
				original: untouched ? original : null,
			}));
		}
	},
},
```

### Shortened pattern (no rollback)

The owner chose to keep the optimistic value when the save fails. The reducer has no restore, but the failure action is still dispatched and stored: a report with no dispatch leaves state saying nothing went wrong.

```typescript
// reducer: the failure case records the error and restores nothing
.addCase(updateDemoFailure, (state, action) => {
	state.error = action.payload.error;
})

// listener: report, then dispatch — no snapshot, no check
{
	actionCreator: updateDemo,
	effect: async (action, { dispatch }) => {
		if (!updateDemo.match(action)) return;
		try {
			const result = await updateDemoApi(action.payload);
			dispatch(updateDemoSuccess(result));
		} catch (err) {
			reportError('demos/updateDemo', err);
			dispatch(updateDemoFailure({ error: errorMessage(err, 'Failed to update demo') }));
		}
	},
},
```

### Key points

- **`getOriginalState()`** (from `listenerApi`) returns state at the moment the action was dispatched, before any reducer ran. Snapshot it BEFORE `await` — by the time the API call resolves, `getState()` reflects the optimistic write.
- **The success case replaces the full record**, never merges — the server may add fields the patch didn't touch (`updatedAt`, etc.).
- **The reducer's `if (existing)` guard is fine** per cardinal rule #2: it's a data-invariant null check, not a business decision.
- **When to use rollback** — when failure has user-visible consequences (form re-prompts, retry buttons, "couldn't save" UI). When NOT — fire-and-forget telemetry, analytics, background sync where the user neither sees nor cares about server failures.

### Snapshot, or a state that says "in between"

The state must say what is true in the application. Choose by asking whether the wait is a real state of the entity:

- **The wait is a real state: declare it.** An approval being decided, an order being cancelled, a payment being confirmed: while the server has not answered, the entity is neither as it was nor as it will be. Give it that status (`deciding`, `cancelling`) and keep it in the store. A selector decides what the screen shows (hide it, or show it as busy). On a refusal the listener sets the status back; on success, or when another event removes the entity first, it leaves through the normal path. Nothing is put back, so nothing dead can return. Choose this whenever another event can change or remove the entity during the wait, or when the state is saved and restored.
- **The wait is not a state anyone needs: snapshot.** Renaming an item, toggling a setting: the new value is simply shown early and nothing else writes the entity meanwhile. Use the rollback pattern above. Before the listener restores the snapshot it checks that the entity is still there and still carries the optimistic value; if another event changed or removed it, the listener restores nothing and only reports the failure.

```typescript
// in-between state: the approval stays in the store while it is decided
dispatch(approvalDeciding({ approvalId }));                       // status: 'deciding'
const result = await decideApproval(approvalId, decision);
if (!result.ok) {
	// expected: the run was stopped first; its event has already removed the approval
	if (result.reason !== 'run_stopped') reportFailure('approvals/decide', result.reason);
	dispatch(approvalDecisionRefused({ approvalId, reason: result.reason }));   // status back to 'pending'; the reducer's null guard skips an approval the feed already removed
}
```

## Error Handling

Always handle errors — report, then dispatch a failure action; never let them fail silently. Which call to make, which reasons are expected outcomes, and why the report comes first: [SKILL.md → Reporting failures](SKILL.md#reporting-failures).

```typescript
{
	actionCreator: submitOrder,
	effect: async (action, { dispatch, getState }) => {
		const cartId = getState().cart.id;

		// Validate preconditions first — the journey should make this impossible
		if (!cartId) {
			reportUnexpected("orders/submitOrder", "no active cart");
			dispatch(submitOrderFailure({ error: "No active cart" }));
			return;
		}

		try {
			const order = await createOrder({ cartId });
			dispatch(submitOrderSuccess({ orderId: order.id }));
			dispatch(clearCart());
		} catch (e) {
			reportError("orders/submitOrder", e);
			const message = e instanceof Error ? e.message : "Order failed";
			dispatch(submitOrderFailure({ error: message }));
		}
	},
},
```

## Where Do Cross-Branch Listeners Live?

When a listener reacts to action `A` (owned by branch X) and dispatches action `B` (owned by branch Y), it lives in **branch Y's `listener.ts`** — the branch whose data the effect is producing.

```typescript
// Example: on auth/loginSuccess, fetch the user's cart from the server.
// loginSuccess is auth's action; the effect populates cart's data.
// → put this listener in store/cart/cart.listener.ts, NOT auth.

// store/cart/cart.listener.ts
{
	actionCreator: loginSuccess,
	effect: async (action, { dispatch }) => {
		try {
			const items = await fetchCartFromServer(action.payload.userId);
			dispatch(cartFetchedFromServer(items));
		} catch (err) {
			reportError("cart/fetchCartOnLogin", err);
			dispatch(cartFetchFailure({ error: errorMessage(err, "Failed to load the cart") }));
		}
	},
}
```

**Why this rule:** the listener's effect *produces* data for the target branch. Co-locating it with the branch that owns the produced data keeps related code together — when you change cart's state shape, you change cart's listeners; auth doesn't care.

A listener that produces side effects **outside the store** (logging, analytics, UI toasts) lives wherever the *trigger* makes most sense — usually in `store/ui/` or `store/app/`.

### Cross-Branch Cleanup on Entity Delete

When an entity in one branch can be deleted while another branch holds entity-scoped state, the other branch listens for the delete and cleans up.

```typescript
// store/upload/upload.listener.ts
{
	actionCreator: deleteDemoSuccess,
	effect: (action, { dispatch, getState }) => {
		if (getState().upload.shorthand === action.payload.shorthand) {
			dispatch(resetUpload());
		}
	},
},
```

It's a small app decision ("does this delete affect us?") made by the listener that owns the affected state. The sibling branch stamps the in-flight entity ID on its state (`upload.shorthand`); the listener compares. Per the cross-branch rule, the listener lives in the branch whose state it resets — not in `demos.listener`.

## Reading State Inside Listeners

```typescript
{
	actionCreator: fetchServiceQueue,
	effect: async (_, { dispatch, getState }) => {
		// Access state with getState()
		const shopId = getState().shop.id;
		const userId = getState().user.profile?.id;

		if (!shopId || !userId) {
			reportUnexpected("service/fetchServiceQueue", "missing shop or user");
			dispatch(fetchServiceQueueFailure({ error: "Missing context" }));
			return;
		}

		try {
			const queue = await fetchQueue({ shopId, userId });
			dispatch(fetchServiceQueueSuccess(queue));
		} catch (err) {
			reportError("service/fetchServiceQueue", err);
			dispatch(fetchServiceQueueFailure({ error: "Failed to fetch queue" }));
		}
	},
},
```

A listener reads anything from any branch through `getState()`: its own branch, another feature's branch, the router mirror, a flow. That is what one global state is for. When a named selector already returns the value, call it (`selectRun(getState(), runId)`); when none does, read the field directly (`getState().tools.byId`). Do not add a selector only so that a listener avoids reading another branch's state. See [selectors.md → Any read may cross branches](selectors.md#any-read-may-cross-branches).

## Chaining Actions

Listeners can dispatch multiple actions to orchestrate complex flows:

```typescript
{
	actionCreator: appInit,
	effect: async (_, { dispatch }) => {
		// Load in sequence
		const config = await fetchAppConfig();
		dispatch(appConfigLoaded(config));

		// Parallel loads after config
		await Promise.all([
			dispatch(fetchUser()),
			dispatch(fetchProducts()),
		]);

		dispatch(appReady());
	},
},
```

## Common Mistakes

### Business logic in component
```typescript
// ❌ Wrong — listener job done in component
function Checkout() {
	async function handleSubmit() {
		if (!validateCart()) return;
		const order = await api.createOrder();
		router.push("/success");
	}
}

// ✅ Correct — component dispatches, listener handles everything
function Checkout() {
	function handleSubmit() {
		dispatch(submitOrder());
	}
}
```

### Reading a payload with a cast
```typescript
// ❌ Wrong — a cast the lint rule (assertionStyle: "never") rejects, and a lie if the matcher widens
effect: (action) => { const { id } = action.payload as { id: string }; }

// ✅ Correct — the creator's own guard narrows; RTK reads the same predicate
effect: (action) => {
	if (!checkStarted.match(action)) return;
	const { id } = action.payload;
}
```

### Letting a stale run release shared hardware
```typescript
// ❌ Wrong — the previous attempt's late frame loop closes the camera the current attempt opened
if (!isLive(api, id, key)) { closeCamera(id); return; }

// ✅ Correct — a stale run just leaves; the live run (or the backstop, Pattern 13) owns the close
if (!isLive(api, id, key)) return;
```

### What CAN live in a reducer vs what CAN'T

Reducers handle data mapping + low-level data maintenance. They never decide business outcomes.

**✅ Allowed in reducer — data invariant guards:**

```typescript
// Dedupe — pushing an ID already in items would corrupt the collection
.addCase(fetchDemoByIdSuccess, (state, action) => {
	const d = action.payload.demo;
	state.byId[d.shorthand] = d;
	if (!state.items.includes(d.shorthand)) {
		state.items.push(d.shorthand);
	}
	delete state.errorById[d.shorthand];
})

// Cascade-delete within the same branch — removing an entity cleans its satellites
.addCase(removeDemo, (state, action) => {
	const { shorthand } = action.payload;
	state.items = state.items.filter((s) => s !== shorthand);
	delete state.byId[shorthand];
	delete state.errorById[shorthand];
	if (state.activeShorthand === shorthand) state.activeShorthand = null;
})

// Store the filtered list a listener computed (the reducer never filters)
.addCase(productsFiltered, (state, action) => {
	state.filteredItems = action.payload.filteredItems;
})

// Defensive null guard — entity may not be in byId at action time
.addCase(updateDemo, (state, action) => {
	const { shorthand, patch } = action.payload;
	const existing = state.byId[shorthand];
	if (existing) state.byId[shorthand] = { ...existing, ...patch };
})
```

**A repeated event from a live feed is dropped by the listener.** A socket or a push channel can deliver the same event twice (after a reconnect, for example). Recognising "I have already applied this event" and dropping it is the job of the listener that receives the feed: it compares the event's sequence number or id with what the store has seen and returns before it dispatches anything. The dedupe above is a different thing: it keeps one collection free of a repeated ID whatever action arrives, and it stays in the reducer.

```typescript
// the feed's listener: drop an event the store has already applied
effect: (action, { dispatch, getState }) => {
	const { event } = action.payload;
	if (event.sequence <= getState().feed.lastSequence) return;   // a replay
	dispatch(feedEventSeen({ sequence: event.sequence }));
	dispatch(orderChanged({ order: event.order }));
},
```

**A fast feed needs a recorded choice.** A live feed can send many events a second, and each dispatch is a store write and a render. The feed's listener does one of two things, and the project's decision log says which and why:

- **Dispatch every event.** Right when the feed is slow, or when each event must show at once.
- **Collect and dispatch one batch per interval.** The listener keeps the events that arrive within the interval and dispatches them together in one action; the reducer applies the batch in order. The interval is a reducer default (`feed.batchWindowMs`), like a search debounce, not a constant in the listener.

Neither is the default. Choose by the feed's rate; an unrecorded choice is the mistake.

**A late answer is dropped by the listener too.** Two cases are the same decision as a replay. An update that is older than what the store holds (a snapshot read before a later event landed) is not written over the newer one. A result for a screen the customer has left (the trace of order A arriving after they opened order B) is not written at all. In both, the listener that receives the answer reads the store, compares, and returns before it dispatches. The reducer does not carry an `if (incoming.updatedAt < existing.updatedAt) return;` or an `if (action.payload.orderId !== state.orderId) return;`.

```typescript
// the listener that receives an order update: keep the newer report
effect: (action, { dispatch, getState }) => {
	const { order } = action.payload;
	const held = selectOrder(getState(), order.id);
	if (held && order.updatedAt < held.updatedAt) return;   // older than what we hold
	dispatch(orderChanged({ order }));
},

// the listener that loads a screen: drop a result for a screen the customer left
const result = await getOrderTrace(orderId);
if (selectOpenOrderId(getState()) !== orderId) return;      // they moved on
dispatch(traceLoaded({ orderId, steps: result.steps }));
```

**❌ Not allowed in reducer — business decisions:**

```typescript
// ❌ Conditional outcome — listener decides which action to dispatch
.addCase(checkoutClicked, (state) => {
	if (state.items.length > 0) state.status = 'pending-payment';
	else state.error = 'Cart is empty';
})

// ❌ A reducer cannot see another branch — the listener reads it and gates
.addCase(deletePost, (state, action) => {
	if (state.user.role !== 'admin') return;
	delete state.byId[action.payload.id];
})

// ❌ Add-or-increment decision — listener splits into two actions
.addCase(addToCart, (state, action) => {
	const existing = state.byId[action.payload.id];
	if (existing) existing.quantity += 1;                       // ← decision
	else state.byId[action.payload.id] = { ...action.payload }; // ← decision
})
// ✅ instead: listener dispatches either incrementCartItemQuantity or addCartItem
//    based on getState() — reducer cases stay pure assignment.

// ❌ Phase or status guard — the reducer ignores an action that arrived at the wrong moment
.addCase(clearCartConfirmed, (state) => {
	if (state.clearing.phase !== 'confirming') return;          // ← decision: "should this confirm count?"
	state.clearing.phase = 'clearing';
})
// ✅ instead: the listener on the confirm click reads the phase with getState() and dispatches
//    clearCartStarted only when it counts (a double click, a stale attempt and a late answer
//    all stop there). The reducer applies clearCartStarted without looking.

// ❌ Async work
.addCase(fetchDemos, async (state) => {
	state.items = await fetch('/demos');
})
```

**Rule of thumb:** if the guard asks "is this data in a consistent state?" → reducer. If it asks "should this happen?" → listener. A reducer never ignores an action because of a phase, a status, an attempt number, or because its payload is older than, or for a different entity than, what the state holds: if an action should not count, the listener does not dispatch it. The null guard (`if (existing)`) stays allowed, because it only avoids writing to something that is not there.

Keep reducer logic to a minimum either way. Dedupe and cascade-delete are acceptable but not free — they widen the reducer's surface area, so use them only when the invariant they protect is genuinely the reducer's responsibility.
