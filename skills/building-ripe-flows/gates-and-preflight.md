# Gates — a Precondition Is a Step

## When to read this

- A step needs a precondition: a permission, a switch of the device, a network that answers.
- A whole journey needs a precondition before its first step.
- A precondition can change outside the app while the journey waits.

The gate code is shipped in `files/store/journey/gate.ts`: the types `Gate` and `GateStatus`, the entry effect `checkGate`, and the selector `selectGateStatus`. A gate adds one step to the declaration, one literal `Gate`, two `api/` functions and one step component.

The complete example is the camera gate of the capture journey:

| File | Part |
|---|---|
| `examples/store/capture/capture.listener.ts` | The `Gate` literal, the entry that calls `checkGate`, the refusal in the brain, the re-check request. |
| `examples/store/capture/api/probeCameraPermission.ts`, `requestCameraPermission.ts` | The two functions that answer the gate. |
| `examples/components/CameraPermissionStep/` | The step component. |
| `examples/store/capture/__tests__/capture.gate.test.ts` | The tests. Copy the groups that fit the gate. |

## Rules

### A gate is a step, immediately before the first step that needs it

**Why:** a precondition that is asked at the start of the app, or at the start of the journey, asks users who never reach the step that needs it.
**Rule:** a precondition is one step of the `steps` list in `flows.reducer.ts`. Its place is immediately before the first step that needs it. A precondition of the whole journey is the first step.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — the group "the camera gate: arriving".
**Code:** `examples/store/capture/types.ts` — `cameraPermission` is declared immediately before `photo`.

### The gate effect is `checkGate`

**Why:** a gate has many cases: a probe in flight, a prompt in flight, a return with Back, a refresh. The shipped tests prove each case of the shipped effect.
**Rule:** the gate declares one literal `Gate` (`flowId`, `step`, `probe`, and `request` when there is something to ask). Its entry has the trigger `isAnyOf(flowStart, flowSetCurrent)`, and its body is `if (!isMine(FLOW_ID, action)) return; await checkGate(api, gate);`. The journey writes no other gate logic.
**Check:** `FLOWS-M-NUANCE-NO-MARK` (a gate that is written by hand needs `cancelActiveListeners`)
**Code:** `examples/store/capture/capture.listener.ts` — `cameraGate` and the first entry under `ENTRY`.

### A probe and a request answer yes or no, and throw when the question fails

**Why:** "the user said no" is an answer, and the gate shows it. A question that failed is a failed call, and a failed call throws so that it becomes a failure action.
**Rule:** each of the two `api/` functions of a gate returns `true` when the precondition holds and `false` when it does not. It throws when the question itself fails. `probe` shows the user nothing. `request` shows the system prompt. `checkGate` has the `try`: it dispatches `flowGateFailure` and blocks the gate. A request that throws does not count as the one time the gate asks.
**Check:** the type `Gate` permits nothing else; `tsc` fails.
**Code:** `examples/store/capture/api/probeCameraPermission.ts`, `examples/store/capture/api/requestCameraPermission.ts`.

### A gate asks one time in a run

**Why:** a system prompt that shows again after the user said no makes the user say no again, and some browsers then block the prompt.
**Rule:** `checkGate` stores `requested: true` in the data of the gate step, and `flowStart` clears it. No other code calls `request`.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — the groups "the camera gate: check again" and "the camera gate: a restored run".
**Code:** `files/store/journey/gate.ts` — `checkGate`.

### A gate holds the journey and gives no result

**Why:** a gate that fails the journey after a wait, or that records "failed", turns a setting the user can fix into a result about the device.
**Rule:** a gate that is not satisfied stays. It has no timer and it writes no result. The `flowNext` effect of the brain refuses on the gate step unless the gate is `satisfied`. The user leaves a gate only when the gate is satisfied, with Back, or with a cancel.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — "a gate that is not satisfied refuses flowNext", "the user says no: the gate is blocked and holds the journey".
**Code:** `examples/store/capture/capture.listener.ts` — the `flowNext` effect, the line with `selectCameraGate`.

### A second check is a second entry

**Why:** a second code path for "check again" does not do what the entry does, and it becomes a second place that moves the journey.
**Rule:** the "Check again" button dispatches one named request. Its effect checks `onStep` and dispatches `flowGoto` to the gate step. The brain commits, and the entry runs `checkGate` again.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — "\"Check again\" goes through the brain: one flowGoto, and the brain commits the step".
**Code:** `examples/store/capture/capture.listener.ts` — the first entry under `NAMED REQUESTS`.

### An event from outside the app is one action, and it takes the path of the button

**Why:** the user can satisfy the gate in the settings of the browser or of the device; a journey that does not see the change stays blocked for no reason.
**Rule:** an entry of the gate step starts a watch through `api/`. The callback of the watch dispatches one action that states the fact (`cameraPermissionChanged`). The effect of the re-check request has the trigger `isAnyOf(<recheck request>, <fact action>)`. The entry that closes what the steps hold open stops the watch.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — the group "the camera gate: an event from outside the app".
**Code:** `examples/store/capture/capture.listener.ts` — the second entry under `ENTRY`; `examples/lib/modules/camera/permissionWatch.ts`.

### The gate component shows the status

**Why:** a component that probes or asks does the work on each render and moves the journey from outside the brain.
**Rule:** the component of a gate step reads `selectGateStatus` through a selector of the feature and shows one of three screens: `checking` with no button, `blocked` with "Check again", `satisfied` with "Continue". "Continue" dispatches `flowNext`.
**Check:** `examples/components/CameraPermissionStep/__tests__/CameraPermissionStep.test.tsx`.
**Code:** `examples/components/CameraPermissionStep/CameraPermissionStep.tsx`.

## What the user sees

The shipped effect gives these behaviours. Do not write code for them.

| The user | The gate |
|---|---|
| Arrives, and the precondition holds | Asks nothing. The journey moves on. |
| Arrives, and the precondition does not hold | Asks one time. A yes moves the journey on. A no blocks. |
| Taps "Check again" | Probes again. Does not ask again. |
| Fixes the precondition outside the app | The watch reports it, and the journey moves on. |
| Returns to a satisfied gate with Back | The gate probes again with no "checking" screen and shows "Continue". It does not send the user forward. |
| Refreshes on a blocked gate | Probes again. Does not ask again. |
| Starts a new run | The gate can ask again. |
