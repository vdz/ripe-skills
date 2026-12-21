# The Brain — the Listener of a Journey

## When to read this

- A journey needs its listener file.
- A step must do work when the journey arrives on it.
- A button must do more than move.
- A journey must start a child journey.

Each journey has one listener file, `src/store/<feature>/<feature>.listener.ts`. It has four groups of entries, in this order:

| Group | Trigger | Job |
|---|---|---|
| The brain | `flowNext`, `flowBack`, `flowGoto` | Decides the move and commits it. |
| Entry | `isAnyOf(flowStart, flowSetCurrent)` | Does the work of a step when the journey arrives on it. |
| Named requests | one feature action for each | Does the work of a tap, stores the result, then asks the brain: `flowNext`, or `flowGoto` to its own step. |
| Sub-flow | a named request, and the `flowDone` of the child | Starts the child journey and continues after it. |

Three complete files are the code for each rule in this guide. Copy the one that is nearest to the journey; change the flow id, the step names and the work.

| File | Journey |
|---|---|
| `examples/store/cleanup/cleanup.listener.ts` | The steps run in the declared order. No address. |
| `examples/store/troubleshoot/troubleshoot.listener.ts` | The brain chooses the next step. A check on entry, a retry, a child journey. |
| `examples/store/capture/capture.listener.ts` | A journey about one entity. A gate, and a camera that opens and closes with a step. |

The shipped helpers are in `files/store/journey/guards.ts`: `isMine`, `onStep`, `arrivedOn`, `isChildDone`, `mayReturnTo`.

## Rules

### Only the brain commits a move

**Why:** a second writer of `currentStep` can show a step that the journey did not reach.
**Rule:** only the brain effects of `<feature>.listener.ts` (the effects of `flowNext`, `flowBack` and `flowGoto`) dispatch `flowSetCurrent` and `flowDone` for the flow of the feature. Each other entry, and each component, dispatches a request. Each brain has the three entries. The restore of local persistence asks with `flowGoto` for the current step, so a brain with no `flowGoto` entry does not start the work of a restored step.
**Check:** `FLOWS-H-CURRENTSTEP-WRITER`, `FLOWS-M-MOVE-OUTSIDE-BRAIN`, `FLOWS-H-BRAIN-NO-GOTO`
**Code:** `examples/store/cleanup/cleanup.listener.ts` — the three entries under `THE BRAIN`.

### An effect of a flow action starts with `isMine`

**Why:** the eight actions are shared by all flows, so an effect with no check also runs for the other journeys.
**Rule:** the first line of an effect that a flow action triggers is `if (!isMine(FLOW_ID, action)) return;`, or `arrivedOn`, which includes it.
**Check:** `FLOWS-H-EFFECT-NOT-MINE`; `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "a request for another flow changes nothing here".
**Code:** `files/store/journey/guards.ts` — `isMine`.

### A decision is a pure function

**Why:** a decision inside a listener can only be tested through a store; a pure function is tested with one call for each case.
**Rule:** for a choice between steps, the brain reads the state, calls a function of `src/lib/utils/<feature>/`, and dispatches. The function takes the declared `steps` as an input and holds only the skips. A step with one possible next step uses `nextStep(flow)`.
**Check:** `FLOWS-H-DECISION-PLACEMENT`
**Code:** `examples/lib/utils/troubleshoot/decide.ts` with its test `__tests__/decide.test.ts` — `routeFromTriage`, `afterCheck`.

### A named request never names another step

**Why:** a request that names a different step is a second place that decides the move.
**Rule:** the effect of a named request checks `onStep`, does its work, and stores the result with `setStepData`. It ends in `flowNext`, or in `flowGoto` to its own step, which runs the entry of the step again. It never dispatches `flowGoto` with a different step. The name of the action is `<step><Verb>Requested`.
**Check:** `FLOWS-M-MOVE-OUTSIDE-BRAIN`
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — `triageSubmitRequested` ends in `flowNext`; `updateInstallRequested` ends in `flowGoto` to its own step.

### An entry effect is safe to repeat

**Why:** a refresh, a retry and a return with Back each enter the step again, so the effect runs again.
**Rule:** the work of a step is one entry with the trigger `isAnyOf(flowStart, flowSetCurrent)`. Its first line is `if (!arrivedOn(api, FLOW_ID, STEP.x, action)) return;`. Then it resets the values it writes. Then it does the work. `arrivedOn` also stops an older run of the same entry, so one arrival gives one result.
**Check:** `FLOWS-H-ENTRY-NOT-IDEMPOTENT`
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — the entry of the `connectivity` step.

### A listener asks `onStep` again after each `await`

**Why:** while the work is in flight the user can leave the step, and a late result belongs to a run that is gone. A fact that the result holds for a different branch is not lost: the live feed or the next request of that branch brings it again.
**Rule:** the line after each `await` in an effect of a journey is `if (!onStep(api, FLOW_ID, STEP.x)) return;`. Nothing is dispatched before that line, a fact for another branch included: a late result is dropped whole.
**Check:** `FLOWS-H-NO-ONSTEP-AFTER-AWAIT`; `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "a result that lands after the user left the step is dropped".
**Code:** `examples/store/cleanup/cleanup.listener.ts` — the entry of the `cleaning` step.

### A second tap does nothing while the work is in flight

**Why:** a second tap starts the work a second time, and work such as an upload cannot be taken back. A flag that is saved as set belongs to a request that stopped when the page went away: after a refresh, no result comes to clear it, and the step refuses each tap.
**Rule:** a named request that awaits stores a flag in the data of its step before its first `await`. It returns when the flag is set. The effect that stores the result of the work clears the flag. Each step with such a flag has an entry effect, and the entry effect writes the flag on each arrival: set when the id of work is saved, clear when no id is saved. The button is disabled while the flag is set.
**Check:** `FLOWS-H-FLAG-NOT-RESET`; `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "a second tap does nothing while the install starts and while it runs"; `examples/store/capture/__tests__/capture.gate.test.ts` — "arriving on the photo step clears an old failure and an old \"in flight\", and keeps the photo".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — `updateInstallRequested` and the entry of the `update` step (`installing`); `examples/store/capture/capture.listener.ts` — `photoTakeRequested` and the entry of the `photo` step (`taking`).

### Work that a server runs is joined, not started again

**Why:** the app shows state and does not own the work. An install that a server runs goes on when the page is gone, so a refresh or a return that starts the work again gives the server two installs.
**Rule:** the server must give each work an id and answer for it. The data of the step holds the id, and the entry of the step reads it on each arrival. There are two forms.
- **A tap starts the work.** Only the named request starts it. The named request stores the id and dispatches `flowGoto` to its own step, so the entry runs. With an id, the entry asks the server for that work and stores the answer. With no id, the entry starts nothing. The id is removed only when the server says that the work is over. While an id is saved, the named request starts no work: it dispatches `flowGoto` to its own step.
- **The step starts the work with no tap.** Only the entry starts it. The entry stores the id together with the value that the work is for. With an id for the same value, the entry asks the server for that work and stores the answer. With no id, or with an id for a different value, the entry starts the work one time. The id stays when the work is over, so a later arrival reads the answer again and starts nothing.

Known limit of the two forms: when the user leaves the step or refreshes before the start request answers, no id is saved, and the server can hold work that the app does not know.
**Check:** `FLOWS-H-ENTRY-NOT-IDEMPOTENT`. A tap: `examples/store/troubleshoot/__tests__/troubleshoot.refresh.test.ts` — "a refresh during the install joins the same install and starts no second one"; `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the group "work that the server runs: the update". No tap: `examples/store/capture/__tests__/capture.refresh.test.ts` — "a refresh during the check of the photo joins the same check and starts no second one"; `examples/store/capture/__tests__/capture.gate.test.ts` — the group "the confirm step: work that starts with no tap".
**Code:** a tap: `examples/store/troubleshoot/troubleshoot.listener.ts` — the entry of the `update` step and `updateInstallRequested`; `examples/store/troubleshoot/api/startInstall.ts`, `api/installFinished.ts`. No tap: `examples/store/capture/capture.listener.ts` — the entry of the `confirm` step; `examples/store/capture/capture.selectors.ts` — `selectPhotoCheckId`; `examples/store/capture/api/startPhotoCheck.ts`, `api/photoCheckFinished.ts`.

### A failure is dispatched and stored

**Why:** a failure that changes nothing leaves the user on a screen that does not answer.
**Rule:** an `api/` function throws when the call fails. The effect has one `try` round the call. The `catch` dispatches the failure action of the call with `failure: thrownFailure('<feature>/<function>', error)` and, if the flow is still on the step, stores `failed: true` in the data of the step. The journey stays on the step.
**Check:** `examples/store/cleanup/__tests__/cleanup.listener.test.ts` — "a cleanup that fails dispatches its failure and is stored as failed, and Back returns to the choice".
**Code:** `examples/store/cleanup/cleanup.listener.ts` — the entry of the `cleaning` step.

### Back goes to the step the user came from

**Why:** after the brain skipped a step, the step before in the list is a step the user did not see.
**Rule:** the `flowBack` effect of a journey with an address commits `stepBehind(api, flow)`. The `flowBack` effect of a journey with no address commits `prevStep(flow)`.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts` — the group "moves inside the journey".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — `flowBack`.

### Retry enters the step again

**Why:** a second code path for "try again" does not reset what the entry effect resets.
**Rule:** the retry of a step dispatches `flowGoto` to the same step; the brain commits it when `mayReturnTo(flow, step)` is true, and the entry effect runs. The retry of the journey dispatches `flowStart`. One feature action does the two: `rerun({ step? })`.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "rerun with the step enters it again: the check runs again and the old result is cleared first".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — `flowGoto` and `rerun`.

### What a step holds open is closed when the journey leaves the step

**Why:** a camera or a watch that stays open after its step uses the battery and keeps the indicator of the device on.
**Rule:** the entry effect of the step opens it through `api/`. One more entry, with the trigger `isAnyOf(flowStart, flowSetCurrent, flowDone, flowCancel)`, closes it when the flow is not on the step.
**Check:** `examples/store/capture/__tests__/capture.gate.test.ts` — the group "the photo step".
**Code:** `examples/store/capture/capture.listener.ts` — the entry of the `photo` step and the entry after it.

### A child journey is started by a request and continued by its `flowDone`

**Why:** a parent that watches the steps of its child breaks when the child changes its steps.
**Rule:** three entries. A named request of the parent step dispatches `flowStart` for the child. An effect on `flowDone` checks `isChildDone(action, CHILD_ID)` and `onStep`, copies the result of the child into the data of the parent step, and dispatches `flowNext`. An effect on `isAnyOf(flowSetCurrent, flowCancel)` cancels a child that is active when the parent is not on the step.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the group "the sub-flow: cleanup inside the storage step".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — the three entries under `SUB-FLOW`.

### No listener relies on the order of registration

**Why:** an effect that is correct only after a different effect breaks when a line of `listener.ts` moves.
**Rule:** the listener arrays of the app work in any order, with one exception: the address listeners of the journeys are last.
**Check:** `FLOWS-H-ADDRESS-NOT-LAST`
**Code:** [journey-address.md → The address listeners are registered last](journey-address.md#the-address-listeners-are-registered-last).
