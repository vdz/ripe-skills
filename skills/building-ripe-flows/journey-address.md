# The Address of a Journey

## When to read this

- A journey must have a URL for each step.
- Back, Forward or a refresh must work in a journey.
- A journey is about one entity whose id is in the URL.

The address code is shipped. A journey with an address adds two small files and one route; it writes no address logic.

| Shipped file | Job |
|---|---|
| `files/lib/utils/journeyPath.ts` | The one path format: `<root>/<step>`, `<root>/result`, `<root>/cancelled`. |
| `files/store/journey/address.ts` | `applyAddress` (address to request), `writeAddress` (flow to address), `stepBehind` (the step for Back). |
| `files/lib/utils/journeyHistory.ts` | The record that each history entry of a journey carries. |
| `files/lib/utils/restoreFlows.ts`, `files-local-persistence/store/flows/flows.listener.ts` | The saved run of each flow comes back. Only in an app with local persistence on. |
| `files/lib/modules/router/leftEntry.ts` | Used by `address.ts`. |

## Rules

### Each step of a journey has its own URL

**Why:** with one URL for the whole journey, Back leaves the journey and a refresh loses the place.
**Rule:** a journey that a route shows has an address listener. A child journey that is shown inside a step of its parent has none.
**Check:** `FLOWS-M-JOURNEY-HISTORY`
**Code:** `examples/store/capture/capture.address.listener.ts` — copy it; change the flow id and the two path functions.

### The address code is copied, and the journey declares only its paths

**Why:** the address logic is the part of a journey with the most cases: 18 kinds of Back, Forward, link and refresh. The shipped tests prove each one.
**Rule:** `<feature>.address.listener.ts` is the example file with two entries: `setLocation` calls `applyAddress`; `isFlowMove` calls `writeAddress`. The journey declares one literal `JourneyAddress` with its `flowId`, `match` and `pathOf`.
**Check:** `FLOWS-M-JOURNEY-HISTORY` (the file differs from the example only in the three declared values)
**Code:** `examples/store/troubleshoot/troubleshoot.address.listener.ts` with `examples/lib/utils/troubleshoot/troubleshootPath.ts` — a journey with no entity.

### The address asks, and the brain decides

**Why:** a component or a hook that moves the flow from the URL is a second writer of `currentStep`.
**Rule:** no component of a journey calls the router, and no component reads the location to choose a step. `applyAddress` turns an address into `flowStart` or `flowGoto`; the brain commits or refuses. A step button dispatches `flowNext` or `flowBack`, never a navigation.
**Check:** `FLOWS-H-URL-SYNC-IN-COMPONENT`
**Code:** `files/store/journey/address.ts` — `applyAddress`.

### An address never moves the journey ahead

**Why:** after Back the user can change an answer, and then a step ahead is possibly not on the path. Only `flowNext` reads the answers as they are now.
**Rule:** the `flowGoto` effect of the brain commits a step only when `mayReturnTo(flow, step)` is true: the step is the current one or comes before it. The browser Forward and a typed address of a later step ask for a step ahead, so the brain refuses. `applyAddress` then returns the router to the entry that shows the current step, with no dialog. The user moves ahead with the button of the step.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts` — "refused Forward: the flow stays, and the router returns to the entry that shows the current step", "refused address: a link to a later step changes nothing and leaves no second entry for the current step".
**Code:** `files/store/journey/guards.ts` — `mayReturnTo`; `examples/store/troubleshoot/troubleshoot.listener.ts` — the `flowGoto` effect of the brain.

### One path format

**Why:** a second format gives an address that the listener cannot read.
**Rule:** the two path functions of a journey call `matchJourneyPath` and `journeyPath` with the root of the journey. They do nothing else.
**Check:** `examples/lib/utils/capture/__tests__/capturePath.test.ts`
**Code:** `examples/lib/utils/capture/capturePath.ts` — a root with an entity id; `examples/lib/utils/troubleshoot/troubleshootPath.ts` — a fixed root.

### The id of the entity is part of the run

**Why:** a run about one device that is shown under the address of a different device shows the wrong data with no error.
**Rule:** a journey about one entity starts only from its address: `applyAddress` dispatches `flowStart({ flowId, entity })`. An address with a different id starts a new run, which replaces the run in progress: see [flow-state-model.md](flow-state-model.md) → "A flow has one run". An effect reads the id with `selectFlowEntity`.
**Check:** `examples/store/capture/__tests__/capture.address.test.ts` — the group "a journey about one entity".
**Code:** `examples/lib/utils/capture/capturePath.ts`; `examples/store/capture/capture.listener.ts` — `photoTakeRequested` reads the entity.

### The address listeners are registered last

**Why:** `writeAddress` reads the flow after the brain decided; before the brain it writes the old step.
**Rule:** in `src/store/listener.ts`, the address listeners come after all other listeners.
**Check:** `FLOWS-H-ADDRESS-NOT-LAST`
**Code:** `examples/store/capture/capture.address.listener.ts` — the comment above the array.

### A run comes back after a refresh only with local persistence on

**Why:** the app shows the state, and a refresh makes a new state. Only the saved state of the app can give the run back. A second save for journeys only is a second copy of the run.
**Rule:** a journey has no save code of its own. In an app with local persistence on, the shipped `flows.listener.ts` has two entries. On `stateRestore`, it gives each declared flow its saved run through `flowsInit`. On `appStarted`, it asks the brain of each active run for the current step with `flowGoto`. The brain commits the step, so the entry effect of that step runs again, one time. A journey with no address comes back the same way. The first address after a load asks for no step. In an app with local persistence off, a refresh on a step URL starts a run on the first step.
**Check:** `examples/store/capture/__tests__/capture.refresh.test.ts`; `examples/store/cleanup/__tests__/cleanup.refresh.test.ts` — a journey with no address.
**Code:** `files-local-persistence/store/flows/flows.listener.ts`; `files/lib/utils/restoreFlows.ts`; `files/store/flows/flows.actions.ts` — `flowsInit`. To turn the feature on: `building-ripe-store` → [local-persistence.md](../building-ripe-store/local-persistence.md).

## What the user sees

The shipped code gives these behaviours. Do not write code for them. Each row is a test in `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts`.

| The user | The journey |
|---|---|
| Opens the root address of the journey | A run starts on the first step, and the address shows that step. |
| Moves with a button of a step | The address shows the new step. Back returns to the step before. |
| Presses the browser Back | The address asks the brain for the step behind, and that step shows. |
| Presses Back on the first step | The user leaves the journey to the page that opened it. |
| Types the address of an earlier step | That step shows. |
| Presses the browser Forward after Back | The brain refuses. The router returns to the entry that shows the current step, with no dialog. The button of the step moves the journey ahead. |
| Types the address of a later step | The brain refuses. The address is corrected to the current step, with no dialog. |
| Opens the address of a different entity during a run | A new run about that entity starts on the first step. The first run and the data of its steps are gone. |
| Finishes the journey | The address is `<root>/result`. Back does not return into the finished run. |
| Cancels | The user returns to the page that opened the journey. With no such page, the address is `<root>/cancelled`. |
| Refreshes on a step, with local persistence on | The same step shows with its data, and its entry effect runs again. |
| Refreshes on a step, with local persistence off | A run starts on the first step. |
| Opens a step address with no saved run | A run starts on the first step. |
