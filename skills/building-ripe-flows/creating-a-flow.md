# Creating a Journey

## When to read this

- The app gets a new journey: a wizard, a diagnostic, an eligibility check.
- The app gets its first journey.

Each step below names the file to copy and the parts to change. Do not write a file from a description when an example exists.

## Step 0 — agree the journey with the owner

The owner decides these five things. Write them down before the first file.

1. **The steps.** One step is one milestone of the journey, and not one screen. "Battery" is one step that shows a question and then an advice.
2. **The choices.** Where the path skips a step, and on which answer.
3. **The work.** Which step does work on arrival, and which button does work.
4. **The preconditions.** Which step needs a permission or a device, and thus a gate before it.
5. **The address.** Does a route show the journey? Is the journey about one entity whose id is in the URL?

## Step 1 — pick the example

| The journey | Example | Folder names |
|---|---|---|
| Steps in the declared order, no address | cleanup | `examples/store/cleanup/`, `examples/lib/utils/cleanup/` |
| The brain chooses, a check on entry, a retry, a child journey, an address | troubleshoot | `examples/store/troubleshoot/`, `examples/lib/utils/troubleshoot/` |
| One entity in the address, a gate, a device that a step opens, work of a server that a step starts with no tap | capture | `examples/store/capture/`, `examples/lib/utils/capture/`, `examples/lib/modules/camera/` |

The components of all three are in `examples/components/`.

In a copied file, change only: the flow id, the step names, the payload types, the `api/` functions and the work they do, the text keys. Keep the structure, the guards and the order of the lines.

## Step 2 — the engine, one time for each app

Do this only when `src/store/flows/` does not exist.

1. Copy all of `files/` into `src/`, with the same relative paths. Copy the `files/` of `building-ripe-store` in the same way: the tests wait with its `settle()`.
2. Add the text keys of `ProgressHeader` to the locale file: `progress.back`, `progress.cancel`, `progress.stepOf` (`'Step {{current}} of {{total}}'`).
3. Add `flows: flowsReducer` to the reducer map in `src/store/store.ts`.
4. Only in an app with local persistence on: copy `files-local-persistence/` into `src/` also, and register `listener` of `src/store/flows/flows.listener.ts` in `src/store/listener.ts`, before the address listeners. Then a run comes back after a refresh: `building-ripe-store` → [local-persistence.md](../building-ripe-store/local-persistence.md).
5. Register `listener` of `src/store/monitoring/monitoring.flows.listener.ts` in `src/store/listener.ts`, after the listener of the monitoring context. Each report then has the flow and the step.

The rules: [engine.md](engine.md).

## Step 3 — declare the flow

1. In `src/store/flows/flows.reducer.ts`, replace the example entries of `initialState` with the flows of the app. Each flow: its id in `items`, and its record in `byId`.
2. Write `src/store/<feature>/types.ts` from the `types.ts` of the example: the flow id and the `STEP` map with the same names in the same order.

## Step 4 — the store files of the feature

Copy each file from the example, in this order.

| File | Content | Guide |
|---|---|---|
| `src/lib/utils/<feature>/*.ts` | The decisions, as pure functions. Only when the brain chooses or a step has more than one screen. | [the-brain-listener.md](the-brain-listener.md#a-decision-is-a-pure-function) |
| `<feature>.selectors.ts` | One typed selector for each stored value. | [flow-state-model.md](flow-state-model.md) |
| `<feature>.actions.ts` | One `<step><Verb>Requested` action for each button that does more than move. | [flow-components.md](flow-components.md#one-tap-one-action) |
| `api/<function>.ts` | One function in each file. It returns the answer and throws when the call fails. | `building-ripe-store` |
| `<feature>.listener.ts` | The brain, the entries, the named requests. | [the-brain-listener.md](the-brain-listener.md) |
| `<feature>.reducer.ts` | Only when the feature keeps data of its own. | [flow-state-model.md](flow-state-model.md#the-state-of-the-feature-does-not-move-the-journey) |

A step with a precondition: [gates-and-preflight.md](gates-and-preflight.md).

## Step 5 — the address, for a journey that a route shows

1. Copy the path file: `examples/lib/utils/troubleshoot/troubleshootPath.ts` (a fixed root) or `examples/lib/utils/capture/capturePath.ts` (a root with an entity id). Change the root.
2. Copy `<feature>.address.listener.ts`. Change the flow id and the two path functions.
3. Add one route with a splat: `{ path: '<root>/*', element: <Host /> }`.

The rules: [journey-address.md](journey-address.md).

## Step 6 — the components

1. Copy the host (`examples/components/Capture/` or `Troubleshoot/`). Change the flow id and the list of steps.
2. For each step, copy the example step that is nearest:

| The step | Example |
|---|---|
| Text and one button | `CaptureIntroStep` |
| A question whose answer is stored, with more than one screen | `BatteryStep` |
| A list of choices that moves on | `TriageStep` |
| A list of toggles | `CleanupSelectStep` |
| A check on arrival, with a retry | `ConnectivityStep` |
| A button that does work | `UpdateStep` |
| A gate | `CameraPermissionStep` |
| Work on a rendered element | `PhotoStep` |
| A child journey | `StorageStep` |
| A summary before the end | `SummaryStep` |

3. Copy the result component (`CaptureResult`) when the user sees something after the run.

The rules: [flow-components.md](flow-components.md).

## Step 7 — register

In `src/store/listener.ts`, add the listener array of the feature. Add the address listener after all listeners that are not address listeners. Add the reducer of the feature to `store.ts` only when the feature has one.

## Step 8 — the tests

Copy the test file of each example file that was copied, and change the same names. The table of test files and the rules: [flow-tests.md](flow-tests.md).

## Step 9 — check

1. Run the type check, the lint and the tests.
2. Compare each file that came from `files/` with its source. The only difference is the `initialState` literal in `flows.reducer.ts`.
3. Search the files of the feature for a hook that is not a store hook or a flow hook, a timer, a cast, and `cancelActiveListeners`. Each one needs a line `// NUANCED: <reason>` immediately before it, and a report to the owner.
