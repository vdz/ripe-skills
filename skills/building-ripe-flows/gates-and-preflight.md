# Gates and Preflight — Preconditions as Flow Steps

> **`[contract-only]` — the whole of this file.** Gates are specified by ADR-0010 and ADR-0011. This is the authoritative model; build a gate from this contract and the camera-permission example below.

## When to read this
- A step needs a precondition: a permission, a hardware toggle, a reachable network
- A whole journey (or the whole suite) needs a grant before it can run
- You're tempted to make a missing precondition surface as a test failure
- Deciding at what altitude a permission request belongs

## Contents
- The one idea: a gate is an ordinary step
- The gate machine is a listener
- The same machine outside a flow
- A gate never concludes, never times out, never auto-fails
- The Gatehouse family: Doorman and Switchboard
- Gate vs verdict-bearing test
- Owner-altitude placement
- What was rejected

## The One Idea: a Gate Is an Ordinary Step

A precondition gate is an **ordinary flow step** declared before the step it guards. Adding a precondition to a journey means adding a gate step to the flow's `steps` list in `flows.reducer.ts` — "the manifest is the composition." No engine change, no new branch, no registry, no gate primitive.

```typescript
// a journey that gates camera-permission before the photo step
steps: ['intro', 'cameraPermission', 'photo', 'summary']
//                 └── a gate step ──┘  └ the step it guards
```

A satisfied gate just advances: its listener dispatches `flowNext`, the same intent any step uses. The brain sees an ordinary step reaching `flowNext` and moves on. The gate carries no verdict and needs no special handling.

## The Gate Machine Is a Listener

Every gate, whatever it probes, runs one state machine, and the machine runs in the feature's listener. The gate's step component holds no logic: it renders the gate's state from `flows.data[step]` and dispatches a named action when the customer acts. It does not probe, request, wait or advance.

```
probe ──► satisfied ──────────────────────────► flowNext
   │
   └► not satisfied ──► (optionally) request ONCE
                              │
                              ├► granted ──► satisfied ──► flowNext
                              │
                              └► denied / no request ──► blocked ──► await a re-check action ──► re-probe …
```

- **probe**: check the precondition (is the permission granted? is the toggle on? is the network reachable?). The probe is an `api/` function.
- **request, at most once per activation**: a real request (the OS permission prompt), also an `api/` function. After one denial the gate informs and waits; it does not ask again.
- **satisfied**: the listener dispatches `flowNext`.
- **blocked**: the listener writes `gate: 'blocked'` and stops. The gate waits, indefinitely, for a re-check action: the customer flips the OS setting, returns and taps "Check again", and the component dispatches `cameraPermissionRecheckRequested()`.

The gate's status (`probing | blocked | satisfied`) is R1 intake: the listener writes it into `flows.data[step]` with `setStepData`, and the component and any foreign listener read it from there.

The machine is the entry listener ([the-brain-listener.md → async intake on entry](the-brain-listener.md#async-intake-on-entry)) plus one listener for the re-check:

```typescript
// entry: probe, request once, then satisfied or blocked
{
	matcher: isAnyOf(flowStart, flowSetCurrent),
	effect: async (action, api) => {
		if (!isAnyOf(flowStart, flowSetCurrent)(action) || !isMine(action.payload.flowId)) return;
		const step = selectCurrentStep(api.getState(), FLOW_ID);
		if (step !== STEP.cameraPermission) return;
		api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { gate: 'probing' } }));
		let granted = await probeCameraPermission();
		if (!granted) granted = await requestCameraPermission();   // once per activation
		api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { gate: granted ? 'satisfied' : 'blocked' } })); // inert: always record
		const flow = selectFlow(api.getState(), FLOW_ID);          // re-check after the awaits
		if (granted && flow?.status === 'active' && flow.currentStep === step) {
			api.dispatch(flowNext({ flowId: FLOW_ID }));
		}
	},
},
// re-check: the customer says the setting changed; probe again, never request again
{
	actionCreator: cameraPermissionRecheckRequested,
	effect: async (_action, api) => {
		const step = STEP.cameraPermission;
		if (selectCurrentStep(api.getState(), FLOW_ID) !== step) return;   // a tap that outlived its step is stale
		api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { gate: 'probing' } }));
		const granted = await probeCameraPermission();
		api.dispatch(setStepData({ flowId: FLOW_ID, step, patch: { gate: granted ? 'satisfied' : 'blocked' } }));
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (granted && flow?.status === 'active' && flow.currentStep === step) {
			api.dispatch(flowNext({ flowId: FLOW_ID }));
		}
	},
},
```

The component is a `(data) → screen` function like any step:

```typescript
export function CameraPermissionStep({ flowId, step }: StepViewProps) {
	const dispatch = useAppDispatch();
	const { isActive, data } = useFlowStep(flowId, step);

	if (!isActive) return null;
	if (data.gate !== 'blocked') return <CameraPermissionStepProbing data-testid="camera-permission-step-probing" />;

	return (
		<CameraPermissionStepWrapper data-testid="camera-permission-step">
			<CameraPermissionStepMessage>{text.cameraPermission.blocked}</CameraPermissionStepMessage>
			<CameraPermissionStepRecheckButton onClick={() => dispatch(cameraPermissionRecheckRequested())}>
				{text.cameraPermission.recheck}
			</CameraPermissionStepRecheckButton>
		</CameraPermissionStepWrapper>
	);
}
```

Two first-class knobs, both read by the listener:

- **Strictness**: `required` (default; a blocked gate holds the journey) or `advisory`. An advisory gate's blocked screen offers "Continue anyway", which dispatches its own named action (`cameraPermissionBypassRequested`); a step-guarded listener turns it into `flowNext`.
- **Polarity**: `on` / `off` (gate that a toggle is on, or that it is off).

## The Same Machine Outside a Flow

A precondition is not always part of a journey: a settings screen has a toggle that needs a browser permission. The machine is the same and still runs in a listener; only the flow parts drop out.

- The status (`probing | blocked | satisfied`) is a field in the feature's own branch, not `flows.data`.
- The trigger is the feature's own action (the toggle turned on), not `flowStart`/`flowSetCurrent`.
- Satisfied means the listener dispatches the feature's next action, not `flowNext`.
- Probe, request at most once, blocked, and a named re-check action that probes and never requests: all unchanged. The probe and the request are `api/` functions, and the component renders the status and dispatches.

## A Gate Never Concludes, Never Times Out, Never Auto-fails

This is the correctness heart of the Gatehouse, and the exact legacy defect it removes:

- **Never a verdict.** Verdicts are for tests. A gate produces no `{ verdict }` and carries no test envelope.
- **Never times out.** A blocked gate waits forever for the operator to resolve or abandon. There is no timer.
- **Never auto-fails.** Blocked is not failed. The operator resolves it or abandons the journey.

The recurring legacy defect was a missing precondition masquerading as a device defect — a "test" that failed because the camera permission was off, not because the camera was broken. Gating the precondition *upstream* lets the downstream test assume its precondition and stay a pure interrogator. Mapping an unmet precondition to a fail/timeout verdict re-introduces exactly that defect.

If a missing precondition *should* surface as a result, that is the **brain** deliberately mapping the unsatisfied gate to a nav-status or an early `testDone` — never an implicit side effect of the gate itself.

## The Gatehouse Family: Doorman and Switchboard

Two kinds of gate share the machine and differ only in their probe and their blocked message:

- **Doorman**: a permission gate (camera, motion, location). Probes the permission, requests once, blocks on denial.
- **Switchboard**: a hardware-toggle gate (Bluetooth, Wi-Fi). Probes the toggle's state against its polarity, informs, waits. It has no request step.

Each gate is a step in the flow's `steps` list, a case in the entry listener, a re-check action with its listener, its probe (and request) in the branch's `api/`, and a step component that takes the same `StepViewProps { flowId, step }` as any step. A new kind of gate is a new probe and a new case, not a new engine concept and not a component that wraps the machine.

Both listeners await a real seam (the OS permission API), so both re-read the flow after the await before they ask to advance; the status write before that re-check stays unguarded. See [the-brain-listener.md → the inert-vs-disruptive guard rule](the-brain-listener.md#the-inert-vs-disruptive-guard-rule).

## Gate vs Verdict-Bearing Test

In one journey some steps advance via `flowNext` (gates, plain steps) and others via a domain event like `testDone` (verdict-bearing tests). Both resolve to `flowSetCurrent`, but the reader must not expect a uniform trigger:

| | Gate | Test |
|---|---|---|
| Produces a verdict? | Never | Yes (`pass | fail | skipped | aborted | notSupported | timeout`) |
| Touches the R2 atom? | No | Yes (owns a `TestAtom`) |
| Times out / auto-fails? | Never | May (`timeout` is a verdict) |
| Advances by | `flowNext` from its listener on satisfied | its domain `testDone` |
| Answers | "may this step run?" | "what is the device's condition?" |

A gate **gates** (controls whether a step runs); it does not **conclude** (say what the outcome was).

## Owner-Altitude Placement

*ADR-0010.* A gate lives at the **highest altitude that owns the requirement**:

- **Suite / run altitude** — the whole run needs it (a login grant). Placed once, high.
- **Journey / subsystem altitude** — one journey needs it (camera for the photo journey).
- **Pushed down to a single test** — only that one test cares.

An app/feature-wide grant placed high becomes **transparent once approved** — a satisfied-and-silent no-op the downstream steps never see. Adding a new step that needs that already-granted permission costs *zero* gate wiring. Matching ownership to altitude keeps tests pure interrogators and makes the common approved-permission case free.

## What Was Rejected

Two designs were considered and rejected — don't reach for them:

- **One generic declarative gate component** (configured by data). Rejected: it grows a config surface, reintroducing the name→implementation indirection ADR-0001 escapes. Each gate is its own named step with its own listener case, not one configurable component.
- **Gate outcomes as verdicts** (forcing every gate result into `flows.data` as a pass/fail). Rejected: it is the exact defect being removed — a precondition masquerading as a result. The engine offers no permission primitive; a gate is ordinary composition at its altitude.
