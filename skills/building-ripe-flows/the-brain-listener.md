# The Brain — the Feature Listener That Decides

## When to read this
- Writing the listener that moves a flow
- Adding a branch, skip, or guard to an existing flow
- Wiring async intake that runs when a step is entered
- Adding retry, a sub-flow resume, or a conclude step
- Giving a routed flow its URLs: reading the address as an intent, writing the address when the flow moves
- Debugging "my flow advanced when it shouldn't have" / "it won't advance"

## Contents
- What the brain is
- The anatomy: the eight listener kinds
- The routing brain: `switch(currentStep)` → pure util → `flowSetCurrent`
- Guards are `return undefined`
- The linear default, and the two ways to advance
- Async intake on entry
- Retry is re-entry
- Sub-flow resume on the child's `flowDone`
- Conclude and cancel
- A routed flow: the two address listeners
  - Back navigation: the journey's history record
- The inert-vs-disruptive guard rule
- Re-entry is replay — the contract
- Common mistakes

This is the load-bearing skill file. Everything a journey *does* lives here; the reducer stays dumb and the component stays passive. It builds directly on [building-ripe-store → listeners.md](../building-ripe-store/listeners.md) — a brain is a `Listener[]`, subject to every rule there (the `Listener` interface, `getState()`, cross-branch placement, error handling). This file adds only what's flow-specific.

## What the Brain Is

**The brain is the feature's listeners that own the flow's transitions.** It reacts to the inert intents (`flowNext`, `flowBack`, `flowGoto`), `switch`es on `currentStep`, and delegates each case to a pure decision function in `lib/utils/<feature>/`. Branching, skipping, "may I leave this step?", and "am I done?" all live here — moving-forward logic dispersed across the feature's listeners and pure utils, placed where a reader would intuitively look, while the engine stays deliberately thin (cardinal rule #1).

Why a listener and not a declarative transition table: logic lives in listeners (the Ripe tenet), and a transition table would split behaviour between a data graph and code and reintroduce the config-hell the project escapes (ADR-0003). The payoff is greppability — one file per feature tells you how the whole journey moves.

Every effect that reacts to a **shared flow intent** — `flowNext`, `flowBack`, `flowStart`, `flowSetCurrent`, `flowCancel` — guards its own `flowId` first, because those actions fan out to *every* flow's brain:

```typescript
const FLOW_ID = TROUBLESHOOT_FLOW_ID; // from store/troubleshoot/types.ts
const isMine = (flowId: string) => flowId === FLOW_ID;
// … inside every effect that reacts to a shared flow intent:
if (!flowNext.match(action) || !isMine(action.payload.flowId)) return;
```

The effect receives an `UnknownAction` (see the `Listener` union in `building-ripe-store`), so the creator's own `.match` narrows it before the payload is read — no `action.payload as …`. `api.getState()` is already typed to the app's `RootState` through `AppStartListening`; never write `api.getState() as RootState`.

Two kinds of listener guard *differently* — pasting `isMine` there is a bug:
- **Triggered by a non-flow action.** Route-start (`setLocation`) and retry (`rescan`) carry no `flowId`; they select the flow by its known id instead (see #1 and #5 below).
- **Filtered to a *child* flow.** Sub-flow resume matches the child's `flowDone` with `payload.flowId !== 'cleanup'` — the *opposite* of `isMine` (see #6 below).

## The Anatomy: the Listener Kinds

`troubleshoot.listener.ts` is the reference. A rich brain has up to nine listeners (the eight below plus a cancel listener when the flow owns a child); a linear flow has one or two. Each is a normal entry in the feature's `Listener[]`:

| # | Listener | Trigger | Job |
|---|---|---|---|
| 1 | route-start | `setLocation` | `flowStart` the seeded flow at its route unless a run is active: when idle, or for a fresh run after a completed or cancelled one (a journey about one entity also restarts for a different entity: [creating-a-flow.md](creating-a-flow.md#one-journey-per-entity)) |
| 2 | **the routing brain** | `flowNext` | `switch(currentStep)` → decide → `flowSetCurrent` |
| 3 | positional back | `flowBack` | `flowSetCurrent(prevStep(flow))` |
| 4 | async intake on entry | `isAnyOf(flowStart, flowSetCurrent)` | run a step's probe, write the result via `setStepData`, maybe auto-advance |
| 5 | retry | a feature action (`rescan`) | re-dispatch `flowSetCurrent` to re-fire the entry probe |
| 6 | sub-flow resume | `isAnyOf(flowDone)` filtered to the child | read the child's result, advance the parent |
| 7 | conclude | `isAnyOf(flowStart, flowSetCurrent)` on the terminal step | dispatch the R2 conclusion + `flowDone` |
| 8 | interaction | a domain-named tap (`updateSkipRequested`) | guard the step, settle what the tap cut short, then `flowNext` — Trigger A′ below |

Plus a cancel listener when the flow owns a child (below). Not every flow needs all eight; a plain linear wizard is just #1 + a linear #2.

A flow whose steps have URLs replaces #1 with the address → intent listener and adds a flow → address listener and a `flowGoto` case: [the two address listeners](#a-routed-flow-the-two-address-listeners).

## The Routing Brain

The one listener that turns an intent into a move. It reads the latest intake, delegates the decision to a pure function in `lib/utils/<feature>/`, and commits the single move — always `flowSetCurrent`.

```typescript
{
	actionCreator: flowNext,
	effect: (action, api) => {
		if (!flowNext.match(action) || !isMine(action.payload.flowId)) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (!flow) return;
		const triage = flow.data.triage;
		const go = (step: string | null) => step && api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		switch (flow.currentStep) {
			case 'triage':
				return go(routeFromTriage(triage));            // branch
			case 'connectivity':
				return flow.data.connectivity?.connected
					? go(afterSubsystem('connectivity', triage))
					: undefined;                                 // guard: stay
			case 'battery':
			case 'storage':
			case 'update':
				return go(afterSubsystem(flow.currentStep, triage)); // skip when focused
			default:
				return go(nextStep(flow));                     // linear positional default
		}
	},
},
```

Rules that make this readable:

- **The `switch` reads `currentStep`; each case delegates to a pure util.** `routeFromTriage`, `afterSubsystem` are in `lib/utils/troubleshoot/decide.ts` and take plain data, return a step id. No Redux in the decision, so it's unit-testable on its own.
- **The one move is always `flowSetCurrent`.** The `go` helper is the only writer. `flowNext` never writes state itself.
- **Everyone else asks.** `flowNext`, `flowBack` and `flowGoto` are requests: a component may dispatch one, and so may any listener. A step's own listener (an entry probe, an interaction, a watcher of a run) never dispatches `flowSetCurrent` to another step, even when the destination looks obvious ("the test failed, go back to the policy"). It asks with an intent, or dispatches its domain event (`testRunFailed`) and the brain routes it. Otherwise the order of the steps is written in two places, and the second one skips the brain's checks.
- **`nextStep(flow)` is the linear fallback** — a pure positional helper from the engine. Cases that aren't special fall through to it.

## Guards Are `return undefined`

A guard means "the answer to *may I advance?* is no — stay here." Express it by returning without dispatching:

```typescript
case 'connectivity':
	return flow.data.connectivity?.connected
		? go(afterSubsystem('connectivity', triage))
		: undefined; // no dispatch → currentStep unchanged → user stays on the step
```

The user presses Next, the brain runs, decides "not yet", dispatches nothing. `currentStep` is unchanged, the step re-renders, the guard holds until `data.connectivity.connected` becomes true. There is no separate "blocked" state — staying *is* the block. A gate is the same idea lifted into its own step; see [gates-and-preflight.md](gates-and-preflight.md).

## The Linear Default, and the Two Ways to Advance

The mechanism is always `flowSetCurrent`. The **trigger** is a feature choice.

**Trigger A — the generic `flowNext` intent.** A "Next" button, a linear wizard, a gate that satisfied itself. The brain's `flowNext` case computes `nextStep(flow)` and commits. The minimal linear brain is six lines (`cleanup.listener.ts`):

```typescript
{
	actionCreator: flowNext,
	effect: (action, api) => {
		if (!flowNext.match(action) || action.payload.flowId !== FLOW_ID) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		const next = flow ? nextStep(flow) : null;
		if (next) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: next }));
	},
},
```

**Trigger A′ — a named interaction, turned into `flowNext` by a step-guarded listener.** When a tap has more to say than "next" — it cuts running work short, it must record why, or its destination depends on verdicts the brain owns — the button does not dispatch `flowNext` and never names a step. It dispatches a domain action named for what the customer did, and a listener owns the consequences. On the `update` step, "Skip" while the firmware check is still running is such a tap. The action carries no `flowId`, so the usual `isMine(action.payload.flowId)` guard has nothing to read; the listener guards on the flow's `currentStep` instead:

```typescript
// The button: dispatch(updateSkipRequested()) — no flowId, no step, no opinion.
{
	actionCreator: updateSkipRequested,
	effect: (_action, api) => {
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (flow?.currentStep !== STEP.update) return;   // a tap that outlived its step is stale
		if (flow.data.update?.checking) {                 // settle what the tap cuts short, and say why
			api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { checking: false, skipped: 'customerSkipped' } }));
		}
		api.dispatch(flowNext({ flowId: FLOW_ID }));      // the routing brain (Trigger A) decides where
	},
},
```

The routing brain still decides — `afterSubsystem` picks what follows `update` for a full or a focused run — because the interaction listener only ever asks with `flowNext`. A button that dispatched `flowSetCurrent({ step: 'summary' })` itself would bake today's order into the view: the component would hold a routing opinion the brain owns. When the abandoned `checkFirmware` call resolves later, the entry listener's post-await re-check ([async intake on entry](#async-intake-on-entry)) keeps it from advancing a second time. Name the interaction (`<step><Verb>Requested`), guard the step, settle, then `flowNext`. A plain linear "Next" with nothing to settle may still use `next()` from `useFlowStep` — that is Trigger A as written.

**Trigger B — a domain event.** A step can advance on its own domain action instead of `flowNext` — a test's `testDone`, or here the `update` step's `firmwareUpdated`, dispatched when the install finishes. The brain computes the next step and commits `flowSetCurrent` (or `flowDone` at the end). The trigger is "the work concluded", not "the user clicked next" — but the mechanism is identical:

```typescript
{
	actionCreator: firmwareUpdated,
	effect: (_action, api) => {
		// inert: record the outcome even if the customer has already moved on
		api.dispatch(setStepData({ flowId: FLOW_ID, step: STEP.update, patch: { updated: true } }));
		// disruptive: only the current step of an active flow may move the cursor
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (flow?.status !== 'active' || flow.currentStep !== STEP.update) return;
		api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step: afterSubsystem(STEP.update, flow.data.triage) }));
	},
},
```

The brain couples to the step through its *events*, never by reading the verdict back out of state: it advances because `firmwareUpdated` fired, not because it found `updated: true` in the data bag.

> **`[contract-only]` engine-level default advance — legitimate, but keep it this small.** An engine may add an engine-level `flows.listener.ts` that maps `flowNext` → linear advance (`indexOf + 1` → `flowSetCurrent`, else `flowDone`) for *every* flow, so trivially linear flows and gates need no brain at all. The engine this skill teaches ships no listener. A linear-advance listener no feature calls is dead code, and a `flows.brain.ts` beside the engine is a second decision file (`FLOWS-M-GENERATED-FLOWS`). **Where advance logic lives is the engineer's call — the engine default is enough only for very simple cases; otherwise the feature's listeners dictate movement.** Whichever a project has, the engine listener must stay this simple — it maps one intent to the sole writer and decides nothing else; resist growing it into the driver.

## Async Intake on Entry

A step that must fetch/probe when entered does it in a **listener**, not a component effect — the engine stays synchronous; only the listener awaits. Match on `isAnyOf(flowStart, flowSetCurrent)` (both entry paths) and `switch` on the freshly-set current step.

```typescript
{
	matcher: isAnyOf(flowStart, flowSetCurrent),
	effect: async (action, api) => {
		if (!isAnyOf(flowStart, flowSetCurrent)(action) || !isMine(action.payload.flowId)) return;
		const step = selectCurrentStep(api.getState(), FLOW_ID);
		if (step === 'connectivity') {
			api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { scanning: true } }));
			const { signal } = await scanConnectivity();
			api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { scanning: false, signal } }));
		} else if (step === 'update') {
			api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { checking: true } }));
			const { current } = await checkFirmware();
			api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { checking: false, current } })); // inert: always record
			const after = selectFlow(api.getState(), FLOW_ID);                                         // re-check after the await
			if (current && after?.status === 'active' && after.currentStep === step) {
				api.dispatch(flowNext({ flowId: FLOW_ID }));                                            // already current → skip
			}
		}
	},
},
```

- **The probe lives in the branch's `api/`** (`store/troubleshoot/api/scanConnectivity.ts`) and is `vi.mock`-ed in tests. It is I/O, so it is an api function called from the listener — see [building-ripe-store → api.md](../building-ripe-store/api.md). A deep implementation behind it (a bridge, a codec) sits in `lib/modules/`.
- **The component renders a loading screen off `data.scanning` / `data.checking`** — it never awaits.
- **The entry listener may auto-advance** (the `update` step dispatches `flowNext` when firmware is already current). That's a decision, so it's fine in the brain.
- **Real async listeners must re-check flow state after every `await`.** The `update` case advances after an await, so it re-reads the flow first: by the time `checkFirmware` resolves, the customer may have skipped, gone back or cancelled, and an unchecked `flowNext` would move them off whatever step they are on now. The `setStepData` before the re-check stays unguarded — see [the inert-vs-disruptive guard rule](#the-inert-vs-disruptive-guard-rule). The `connectivity` case only records, so re-checking on the next entry is enough. `[contract-only]` A listener that can be dispatched twice before its first await resolves also holds a synchronous in-flight lock and re-checks "result not already recorded?" after each await, because a recorded-result guard alone leaves a pre-await double-dispatch window.

## Retry Is Re-entry

There is no retry action. To re-run a step's start work, **re-enter the step** — dispatch `flowSetCurrent` for the current step, which re-fires the entry listener above:

```typescript
{
	actionCreator: rescan,
	effect: (_action, api) => {
		const step = selectCurrentStep(api.getState(), FLOW_ID);
		// only the async steps have a probe to re-fire; re-entering anything else is a no-op
		if (step === 'connectivity' || step === 'storage' || step === 'update') {
			api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		}
	},
},
```

Re-dispatching `flowSetCurrent({ step: currentStep })` re-commits the same step, re-firing the `isAnyOf(flowStart, flowSetCurrent)` entry listener, which re-runs the probe and overwrites the step's data. This only works because the entry listener is **idempotent** — it holds no latch, it just overwrites `data[step]`.

Both retry shapes can be packaged as one feature action, `rerun`, that the brain composes from engine actions — no reducer handles it: with a step id it re-enters that step, without one it replays the whole flow. Like `rescan`, it carries no `flowId`, so it names the flow by its known id:

```typescript
// rerun({ step: 'storage' }) re-enters one step; rerun({}) replays the whole flow
{
	actionCreator: rerun,
	effect: (action, api) => {
		if (!rerun.match(action)) return;
		const { step } = action.payload;
		if (step) api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
		else api.dispatch(flowStart({ flowId: FLOW_ID }));
	},
},
```

See [re-entry is replay](#re-entry-is-replay--the-contract) below.

## Sub-flow Resume on the Child's `flowDone`

A sub-flow is a plain second flow — its own declared entry in `flows.reducer.ts`, listener, and step components — with **no nesting primitive** (see [flow-components.md → sub-flows](flow-components.md#sub-flows-are-plain-composition)). The parent launches it with `flowStart` and resumes on the child's `flowDone`:

```typescript
// parent brain: cleanup finished → record freed space, advance past storage
{
	actionCreator: flowDone,
	effect: (action, api) => {
		if (!flowDone.match(action) || action.payload.flowId !== 'cleanup') return; // filter to the child
		const child = selectFlow(api.getState(), 'cleanup');
		const freedGB = Number(child?.data.cleaning?.freedGB ?? 0);
		api.dispatch(setStepData({ flowId: FLOW_ID, step: 'storage', patch: { freedGB, cleaned: true } }));
		api.dispatch(flowNext({ flowId: FLOW_ID }));
	},
},
```

The child needs no R2 — its result lives in its own R1 step data (`child.data.cleaning.freedGB`), which the parent reads and folds into its own step data. Adding a sub-flow costs zero new engine primitives.

## Conclude and Cancel

**Conclude** fires on reaching the terminal step (matched via the entry listener), derives the R2 conclusion with a pure util, and finishes:

```typescript
{
	matcher: isAnyOf(flowStart, flowSetCurrent),
	effect: (action, api) => {
		if (!isAnyOf(flowStart, flowSetCurrent)(action) || !isMine(action.payload.flowId)) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (flow?.currentStep !== 'summary') return;
		api.dispatch(troubleshootConcluded(buildReport(flow.data))); // R2, derived by a pure util
		api.dispatch(flowDone({ flowId: FLOW_ID }));
	},
},
```

**Cancel** cascades to any in-progress child:

```typescript
{
	actionCreator: flowCancel,
	effect: (action, api) => {
		if (!flowCancel.match(action) || !isMine(action.payload.flowId)) return;
		const child = selectFlow(api.getState(), 'cleanup');
		if (child && child.status === 'active') api.dispatch(flowCancel({ flowId: 'cleanup' }));
	},
},
```

## A Routed Flow: the Two Address Listeners

When every step has its own URL ([flow-components.md → every step gets a URL](flow-components.md#every-step-gets-a-url--the-url-is-a-projection)), the brain keeps the address and the flow in step. The only hook that touches the address is the bridge effect in `App.tsx`, which dispatches `setLocation`. Everything after that is listeners.

**`flowSetCurrent` has the last word.** A step is the current step only because `flowSetCurrent` set it. An address asks; it never moves the flow. The listener reads the address, the brain decides, and when `flowSetCurrent` did not move the flow to the step the address names, the address goes back to the step that was set.

**Every entry the journey writes carries a record.** The record is what makes Back, Forward and the end of the journey land where the user expects. The listeners below write it and read it; [back navigation](#back-navigation-the-journeys-history-record) explains it and holds the two helper files.

```typescript
import { NavigationType } from 'react-router-dom';
import { entriesBackTo, isJourneyEntry, journeyBehind, journeyTrail, startEntry, stepEntry } from '@/lib/utils/journeyHistory';
import { leftEntry } from '@/lib/modules/router/leftEntry';

const isFlowMove = isAnyOf(flowStart, flowSetCurrent, flowDone, flowCancel);
/** Backstop: a go-back that never lands must not hold the listener open. */
const POP_WAIT_MS = 1000;
```

**Address → intent.** `setLocation` is what the user asked for: a typed address, a link, browser Back or Forward. The listener reads the address with the journey's one format and turns it into a flow action. It replaces the plain route-start listener (#1).

```typescript
{
	actionCreator: setLocation,
	effect: async (action, api) => {
		if (!setLocation.match(action)) return;
		const { pathname } = action.payload.location;
		const { router } = api.extra;
		if (pathname !== router.state.location.pathname) return;            // an older address: the newer one brings its own setLocation
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (!flow) return;
		const address = matchTroubleshootPath(pathname, flow.steps);
		if (address === null) return;                                       // another screen's address
		const finished = flow.status === 'completed' || flow.status === 'cancelled';
		if (flow.status === 'idle' || (finished && address.entry)) {
			api.dispatch(flowStart({ flowId: FLOW_ID }));                    // route-start, or a fresh run; the next listener writes the first step's address
			return;
		}
		if (flow.status === 'active' && address.step !== null && address.step !== flow.currentStep) {
			api.dispatch(flowGoto({ flowId: FLOW_ID, step: address.step })); // an intent: the brain decides
		}
		const resolved = selectFlow(api.getState(), FLOW_ID);
		if (!resolved) return;
		const canonical = troubleshootPath(resolved);
		const { location, historyAction } = router.state;
		if (canonical === location.pathname) return;
		// From here: flowSetCurrent did not set what this address names (the brain refused, or it names no step).
		if (address.entry) {
			// the root resumes an active journey: this entry becomes the visit's first
			await router.navigate(canonical, { replace: true, state: startEntry(historyAction === NavigationType.Push) });
			return;
		}
		const trail = journeyTrail(location.state);
		if (resolved.status === 'active' && resolved.currentStep !== null) {
			// a refused Forward: an entry behind this one shows the current step. Go back to it; do not write a second copy
			const n = entriesBackTo(location.state, resolved.currentStep);
			if (n > 0) {
				await router.navigate(-n);
				return;
			}
		} else if (resolved.status !== 'active' && isJourneyEntry(location.state)) {
			// an old entry of a finished journey (reached by Forward): go back to where the journey ended
			if (resolved.status === 'cancelled' && journeyBehind(location.state)) {
				await router.navigate(-(trail.length + 1));
				return;
			}
			if (trail.length > 0) {
				await router.navigate(-trail.length);
				return;
			}
		}
		// anything else (a typed address, an entry with no record, a refused Back) is corrected in place.
		// The entry keeps its record, because it stays where it is in history.
		await router.navigate(canonical, { replace: true, state: location.state });
	},
},
```

**The `flowGoto` case.** The address named a step; whether the journey may be there is a decision, so a pure util makes it and the brain commits:

```typescript
{
	actionCreator: flowGoto,
	effect: (action, api) => {
		if (!flowGoto.match(action) || !isMine(action.payload.flowId)) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (!flow || flow.status !== 'active') return;
		const { step } = action.payload;
		if (!mayReturnTo(flow, step)) {
			api.dispatch(stepRefusedShown({ step }));                        // expected: stepNotReachable — tell the user, stay
			return;                                                         // the address listener puts the URL back
		}
		api.dispatch(flowSetCurrent({ flowId: FLOW_ID, step }));
	},
},
```

```typescript
// src/lib/utils/troubleshoot/decide.ts
/** An address may take the journey back to a step it passed, never ahead of where it is. */
export const mayReturnTo = (flow: FlowInstance, step: string): boolean => {
	const target = flow.steps.indexOf(step);
	return target >= 0 && target < stepIndex(flow);
};
```

**Flow → address.** A move that began in the flow (a tap, an entry probe, the conclusion) reaches the address bar here:

```typescript
{
	matcher: isFlowMove,
	effect: async (action, api) => {
		if (!isFlowMove(action) || !isMine(action.payload.flowId)) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (!flow) return;
		const { router } = api.extra;
		const { location } = router.state;
		const shown = matchTroubleshootPath(location.pathname, flow.steps);
		if (shown === null) return;                                         // the user is on another screen: leave its address alone
		const canonical = troubleshootPath(flow);
		if (canonical === location.pathname) return;                        // the move came from the address: nothing to write
		if (flowStart.match(action)) {
			// the root (or a cold link) becomes the journey's first entry; Back from it leaves the journey
			await router.navigate(canonical, { replace: true, state: startEntry(router.state.historyAction === NavigationType.Push) });
			return;
		}
		if (flowSetCurrent.match(action)) {
			// finished in the same turn: the done or cancel effect writes the address
			if (flow.status !== 'active' || flow.currentStep === null) return;
			// a step an entry behind this one shows: go back to that entry, so browser Back stays in step
			const n = entriesBackTo(location.state, flow.currentStep);
			if (n > 0) await router.navigate(-n);
			// an earlier step no entry behind shows (a journey opened cold on a later step): this entry shows it
			else if (shown.step === null || flow.steps.indexOf(flow.currentStep) < flow.steps.indexOf(shown.step)) {
				await router.navigate(canonical, { replace: true, state: location.state });
			} else await router.navigate(canonical, { state: stepEntry(location.state, shown.step) }); // progress: a new entry
			return;
		}
		const depth = journeyTrail(location.state).length;
		if (flowCancel.match(action) && journeyBehind(location.state)) {
			await router.navigate(-(depth + 1));                             // cancelled: back to the page the journey was opened from
			return;
		}
		// Done (or cancelled with no app page behind): go back to the journey's first entry, then make that
		// entry the result. One Back from the result leaves for the page before the journey.
		if (depth > 0) {
			const left = leftEntry(router, location.key);
			await router.navigate(-depth);
			await Promise.race([left, api.delay(POP_WAIT_MS)]);
		}
		const here = router.state.location.pathname;
		if (matchTroubleshootPath(here, flow.steps) !== null && here !== canonical) await router.navigate(canonical, { replace: true });
	},
},
```

**Keep the two address listeners last in the brain's array.** The conclude listener then dispatches `flowDone` before the address listener handles the last step's `flowSetCurrent`, so the last step gets no entry of its own. In the other order the journey still ends in the right place, with one old entry left ahead of the result.

### Back Navigation: the Journey's History Record

What the user gets:

| The user does | What happens |
|---|---|
| Back on the first step | Leaves the journey for the page before it |
| Back on a later step | Shows the previous step. The journey's Back button and the browser's Back do the same |
| A jump back over several steps (a progress header) | Goes back to that step's own entry; no new entry |
| Forward to a step the brain refuses | Returns to the entry that shows the current step |
| Finishes the journey | The result takes the journey's first entry; one Back from it leaves the journey |
| Cancels | Returns to the page the journey was opened from |
| Forward into an old entry of a finished journey | Returns to where the journey ended |
| Refreshes, or reopens the tab | Every entry still has its record, so all of the above still holds |

**The record.** The browser keeps one `state` value for each history entry, and returns it when the user reaches that entry again by Back, Forward or a refresh. Every entry the journey writes puts two facts there: `trail`, the steps that the journey's entries behind this one show, and `behind`, whether an app page lies behind the journey's first entry. With them a listener knows how far to go back, and never has to guess what the user pressed.

Both helper files are copied as they are, like the engine:

```typescript
// src/lib/utils/journeyHistory.ts
/** What a history entry a journey wrote records in the router's location `state`: the steps the journey's
 *  entries behind it show, oldest first, and whether an app page lies behind the journey's first entry. */
export interface JourneyEntry {
	trail: string[];
	/** The journey's root was opened from an app page (a push inside the app): that page lies behind the first entry. */
	behind: boolean;
}

/** Whether `state` is a record a journey wrote. */
export const isJourneyEntry = (state: unknown): state is JourneyEntry =>
	typeof state === 'object' && state !== null && 'trail' in state && Array.isArray(state.trail);

/** The steps the journey's entries behind this one show, oldest first. An entry the journey did not write has none. */
export function journeyTrail(state: unknown): string[] {
	return isJourneyEntry(state) ? state.trail : [];
}

/** Whether the page the journey was opened from lies behind its first entry. Unknown (a cold link) is false. */
export function journeyBehind(state: unknown): boolean {
	return isJourneyEntry(state) && state.behind === true;
}

/** The state of the journey's first entry (written with replace over the root, or a cold link). */
export const startEntry = (behind: boolean): JourneyEntry => ({ trail: [], behind });

/** The state of the entry a step move pushes on top of the entry whose state is `state` and which shows `shown`. */
export function stepEntry(state: unknown, shown: string): JourneyEntry {
	return { trail: [...journeyTrail(state), shown], behind: journeyBehind(state) };
}

/** How many entries back the last entry showing `step` is, or 0 when none behind this one shows it. */
export function entriesBackTo(state: unknown, step: string): number {
	const trail = journeyTrail(state);
	const at = trail.lastIndexOf(step);
	return at < 0 ? 0 : trail.length - at;
}
```

```typescript
// src/lib/modules/router/leftEntry.ts
import type { AppRouter } from '@/router/types';

/** Resolves once the router has left the entry whose location key is `key`. `router.navigate(-n)` returns
 *  before the go-back lands (a browser's `history.go` is asynchronous), so a listener that writes after a
 *  go-back waits for this first. */
export function leftEntry(router: AppRouter, key: string): Promise<void> {
	return new Promise((resolve) => {
		if (router.state.location.key !== key) {
			resolve();
			return;
		}
		const unsubscribe = router.subscribe((state) => {
			if (state.location.key === key) return;
			unsubscribe();
			resolve();
		});
	});
}
```

How the listeners use the record:

- **The start replaces the root.** `/troubleshoot` never stays in history, so Back from the first step leaves the journey. `behind` is true when the root arrived as a push: the user clicked a link inside the app. A typed address or a cold load arrives as `POP`, and nothing is known to lie behind it.
- **A step move writes one of three things.** When an entry behind shows the step, the listener goes back to that entry. When the step is earlier and no entry behind shows it, the listener replaces the current entry and keeps its record. Otherwise the move is progress, and the listener pushes a new entry whose `trail` gains the step just left. So history never holds an earlier step on top of a later one, and no two entries in a row show the same step.
- **Done goes back, then replaces.** The listener goes back `trail.length` entries to the journey's first entry and makes that entry the result.
- **Cancel returns to the origin.** With `behind`, the listener goes back one entry more than done does and writes nothing: the user is on the page they came from, as they left it. Without it, cancel ends like done, on the cancelled path. A journey that always shows its own cancelled screen removes the `flowCancel` branch, and cancel then ends like done.
- **A correction keeps the record or goes back.** `replace` without `state` clears the entry's record, so a correction in place passes `state: location.state`. When the record shows that an entry behind already holds the right page, the listener goes back to it and writes nothing.
- **Read the record from the router.** `router.state.location.state` belongs to the entry the router is on now. The mirror in `state.router` is one render behind.
- **Wait for a go-back before a write that follows it.** `router.navigate(-n)` returns before the browser has moved. `leftEntry` resolves when the router has left the entry, and `POP_WAIT_MS` is only a backstop.
- **The journey's Back button dispatches `flowBack`.** It never calls `navigate(-1)`. The brain picks the step, and the rule above turns the move into a go-back, so both Back buttons leave the same history.

This timing was checked with React Router 6.30 on React 18.3. On another major version, run the back-navigation tests ([flow-tests.md](flow-tests.md#address-listeners)) before you rely on it.

Rules that keep the pair from fighting:

- **One writer per move.** A move that began with an address is corrected by the first listener. A move that began in the flow is written by the second. After an accepted `flowGoto` the address already names the step, so the second listener writes nothing.
- **Compare with the router, not with `state.router`.** The router has the new address the moment `navigate` is called. The mirror in state gets it one render later, through the bridge. A listener that compares with the mirror writes the same address twice when two flow actions arrive in one turn (the terminal step's `flowSetCurrent` and its `flowDone`).
- **Drop an older address.** A `setLocation` whose path is no longer the router's is a late answer: the flow moved on while React was still delivering it. Acting on it sends the journey back a step. The first line of the address listener drops it, and the newer address arrives in its own `setLocation`.
- **`setLocation` carries an address, not a direction.** The listener cannot tell Back from a typed URL, and does not need to: both name a step, and `flowGoto` asks the brain for it. Browser Back over two steps is the same one intent.
- **What an address may reach is the feature's decision.** Some steps have requirements that must be met first, so the brain decides, step by step. The example allows any step before the current one. A journey that skips steps decides from its intake (only a step that holds data), and a journey that allows Forward says so in `mayReturnTo`.
- **A refused address never stays, and the user may be told.** The screen never shows a step `flowSetCurrent` did not set: the address is corrected in place, or the router goes back to the entry that shows the current step. When the journey wants to say so ("you cannot open this step yet; continue where you were"), the refusal opens a declared dialog: `ui.dialogs.stepRefused: { show, step }` with its own open and close actions ([building-ripe-store → state-shape.md](../building-ripe-store/state-shape.md#ui-state-vs-app-state)). A journey that says nothing drops the `stepRefusedShown` line.
- **A finished flow starts again only from the journey's root address.** `/troubleshoot` on a completed or cancelled journey starts a fresh run. Any other address into a finished journey goes back to where the journey ended, or is replaced with the result path when its entry has no record. An address never restarts an active flow for the same entity, so a refresh is safe. The one exception is a journey about one entity: the address of a different entity replaces the unfinished run ([creating-a-flow.md](creating-a-flow.md#one-journey-per-entity)).

Testing the pair: [flow-tests.md → address listeners](flow-tests.md#address-listeners).

## The Inert-vs-Disruptive Guard Rule

*This is the single most important correctness rule in a brain that both writes step data and moves the cursor.*

Split every dispatch the brain makes into two kinds and guard them differently:

- **Inert writes** — `setStepData`. Step-scoped, they never move the cursor. **Always apply; no current-step guard.** A late/background/out-of-order result must still record its own step's data.
- **Disruptive moves** — `flowSetCurrent` / `flowDone`. They move the cursor. **Guard them** with `step === currentStep && status === 'active'`, so a stale or background conclusion cannot phantom-advance the journey.

The [Trigger B](#the-linear-default-and-the-two-ways-to-advance) `firmwareUpdated` listener is the rule in code: the `setStepData` runs first and unconditionally, the `flowSetCurrent` only behind the guard. The `update` case of [async intake on entry](#async-intake-on-entry) splits the same way after its await: it always records, and re-checks before it asks to advance.

Put the guard on the *projection* and you drop legitimate late results; omit it on the *advance* and a stale event phantom-advances. The asymmetry is the rule: guard the cursor move only.

## Re-entry Is Replay — the Contract

`flowStart` + `flowSetCurrent` already express both re-run shapes; no new action is needed (ADR-0008):

- `flowStart` → replay the whole flow (reset to `steps[0]`, clear `data`).
- `flowSetCurrent({ step })` → re-enter one step (re-commit `currentStep`).

Both re-fire the entry listeners matched on `isAnyOf(flowStart, flowSetCurrent)`. **That re-firing is the retry.** The correctness of every replay/rerun depends entirely on those entry effects being idempotent — the listener form is idempotent by construction (it holds no latch; it overwrites `data[step]`). The *component-latch* form of start-on-activation is for one case only, a check that cannot begin until its element is rendered; it is subtler and has a headline bug. Both live in [flow-components.md → mount-once / start-on-activation](flow-components.md#mount-once--start-on-activation), because it's a component-lifecycle concern.

## Common Mistakes

### Deciding in the reducer or the component
The reducer is dumb assignment; the component is a passive projection. If a decision ("which step next?", "may I leave?", "am I done?") lives anywhere but the brain, move it. This is [building-ripe-store cardinal rule #2](../building-ripe-store/SKILL.md#cardinal-rules) applied to flows.

### Reading the verdict back to advance
The brain advances on the *event* (`testDone`, `flowDone`, `flowNext`), never by reading a conclusion back out of the store. The event says the step finished now; a value found in state may be left from an earlier attempt. Once the event has arrived, the brain reads whatever state it needs to decide where to go.

### A non-idempotent entry effect
An entry listener that appends, increments, or latches breaks on re-entry. Entry effects must be safe to run again — overwrite, don't accumulate. If you need a one-time effect, key it on data you can check idempotently, not on a module-level boolean.

### Forgetting the ownership guard on a shared intent
Every effect that reacts to a **shared flow intent** (`flowNext` / `flowBack` / `flowStart` / `flowSetCurrent` / `flowCancel`) starts with `if (!<creator>.match(action) || !isMine(action.payload.flowId)) return`. Two flows share the same eight actions; without the guard, one flow's `flowNext` fires the other's brain. (Effects triggered by a non-flow action like `rescan`, or filtered to a *child* flow, guard differently — don't paste `isMine` there or you'll break them.)

### Casting to reach the payload or the state
`action.payload as FlowPayload` and `api.getState() as RootState` are findings (`STORE-H-CAST`). The creator's `.match` narrows the action; `getState()` is typed through `AppStartListening`. If a cast seems needed, the `Listener` type in `store/types.ts` is the older optional-fields shape — upgrade it to the discriminated union from `building-ripe-store`.

### Expecting `flowGoto` / `flowBack` to work for free
Both are inert intents. `flowGoto` does nothing until the brain has a case for it; a routed flow adds one ([the address listeners](#a-routed-flow-the-two-address-listeners)). `flowBack` is positional (`prevStep`) only because the brain wires it so.

### Syncing the URL from a component
A hook that watches `useLocation()` and dispatches `flowBack`, or watches the flow and calls `navigate`, is the brain's job done in the view: it needs `useEffect`, a ref to remember the last address, and a latch to stop the two directions fighting. The two address listeners do the same with state the store already has. The only address hook in the app is the `setLocation` bridge in `App.tsx`.
