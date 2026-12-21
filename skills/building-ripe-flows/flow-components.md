# The Components of a Journey

## When to read this

- A journey needs its host component.
- A journey needs a step component.
- A step has more than one screen.
- A step must attach work to a rendered element, such as a camera preview.
- A step shows a child journey.

A component of a journey is an ordinary Ripe component: all rules of `building-ripe-components` apply. This guide adds only the rules of a journey.

Two components and one hook are shipped. Copy them with no change.

| Shipped | Job |
|---|---|
| `files/components/FlowHost/` | Shows its children only while the flow is `active`. |
| `files/components/ProgressHeader/` | "Step N of M", with Back and Cancel, only while the flow is `active`. M is the number of declared steps. The text is the key `progress.stepOf`: an app whose journeys have a choice can write it with no numbers. |
| `building-ripe-components` → `files/hooks/useStartOnActivation.ts` | The one hook for work that needs a rendered element. `ripe-init` copies it to `src/hooks/`. |

## Rules

### The host lists the steps

**Why:** a table that maps step ids to components is a second declaration of the journey, and it can differ from the first.
**Rule:** the host component returns `ProgressHeader`, then `FlowHost` with one child for each step, then the result component. It has no logic and no table of steps.
**Check:** `COMPONENT-M-RENDER-REGISTRY`
**Code:** `examples/components/Capture/Capture.tsx` — copy it; change the flow id and the children.

### A step component takes no props and shows only its step

**Why:** a step that a parent must tell "you are current" has two sources for the same fact.
**Rule:** a step component takes no props. Its setup has `const { isActive, ... } = useFlowStep(FLOW_ID, STEP.x)`, and the first line of its return section is `if (!isActive) return null;`.
**Check:** each step test starts with a case in which the run is on another step: `examples/components/CaptureIntroStep/__tests__/CaptureIntroStep.test.tsx` — "shows nothing while the run is on another step".
**Code:** `examples/components/CaptureIntroStep/CaptureIntroStep.tsx` — the smallest step.

### One tap, one action

**Why:** a handler with two dispatches lets a listener see the state between them, and the order becomes a rule that nobody wrote.
**Rule:** a handler of a step dispatches one action. There are three forms:

| The tap | The handler |
|---|---|
| Moves, and stores nothing | `next()` or `back()` from `useFlowStep` |
| Stores one answer that is a literal | `setData({ ... })` from `useFlowStep` |
| Stores a computed value, does work, or stores and moves | `dispatch(<step><Verb>Requested(...))` |

**Check:** `FLOWS-M-ONE-TAP-ONE-ACTION`
**Code:** `examples/components/BatteryStep/BatteryStep.tsx` — the first two forms; `examples/components/TriageStep/TriageStep.tsx` — the third.

### A selector names the screen of a step

**Why:** a component that decides its screen from raw data holds a decision that only a render test can reach.
**Rule:** a step with more than one screen has one selector that returns the name of the screen. The selector calls a pure function of `src/lib/utils/<feature>/`. The component repeats one condition on the name for each element.
**Check:** `FLOWS-H-DECISION-PLACEMENT`
**Code:** `examples/components/BatteryStep/BatteryStep.tsx` with `selectBatteryScreen` and `batteryScreen` in `examples/lib/utils/troubleshoot/decide.ts`. `ConnectivityStep` has the same form, with `selectConnectivityScreen` and `connectivityScreen`.

### A step component holds no effect hook

**Why:** an effect runs on mount, on each change of its inputs and two times in development; work that starts from it starts at times nobody chose.
**Rule:** the work of a step starts in its entry effect in the listener. The one case for a component is work that needs a rendered element: the component renders the element only while the store says the work is ready, and puts the ref of `useStartOnActivation(start)` on it.
**Check:** `FLOWS-M-NUANCE-NO-MARK`
**Code:** `examples/components/PhotoStep/PhotoStep.tsx` — the video is on the page only while the preview is `open`. Tests: `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx`.

### A button waits while its work is in flight

**Why:** the listener drops a second tap, but a button that looks ready and does nothing looks broken.
**Rule:** a button whose request does work is `disabled` while the flag of that work is set, and the step shows that the work is in progress.
**Check:** `examples/components/UpdateStep/__tests__/UpdateStep.test.tsx` — "while the install runs, says so and disables both buttons".
**Code:** `examples/components/UpdateStep/UpdateStep.tsx`.

### A child journey is shown inside the step of its parent

**Why:** a child with its own route leaves the parent step, and Back then has two journeys to go through.
**Rule:** the parent step renders `<FlowHost flowId={CHILD_FLOW_ID}>` with the steps of the child as children. The buttons of the parent step are `disabled` while the child is `active`.
**Check:** `examples/components/StorageStep/__tests__/StorageStep.test.tsx` — "while the child flow is active, shows its step and disables both buttons".
**Code:** `examples/components/StorageStep/StorageStep.tsx`.

### The result is a component that reads the status

**Why:** `currentStep` stays on the last step after the run ends, so a "last step" that shows the result also shows for a cancelled run.
**Rule:** what the user sees after the run is a component next to `FlowHost`. It reads `selectFlowStatus` and returns `null` unless the status is `completed`. A summary that the user sees before the end, with a button, is a step.
**Check:** `FLOWS-H-DONE-BY-CURRENTSTEP`
**Code:** `examples/components/CaptureResult/CaptureResult.tsx` — after the run; `examples/components/SummaryStep/SummaryStep.tsx` — a step.

### A step does not call the router

**Why:** a navigation from a step changes the address before the brain decided.
**Rule:** no component of a journey imports a router hook or calls `navigate`. The route of the journey is one entry with a splat: `path: '<root>/*'`, with the host as its element.
**Check:** `FLOWS-H-URL-SYNC-IN-COMPONENT`
**Code:** [journey-address.md](journey-address.md); the route: `{ path: 'devices/:deviceId/capture/*', element: <Capture /> }`.
