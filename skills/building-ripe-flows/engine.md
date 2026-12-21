# The Flow Engine

## When to read this

- The app gets its first journey, and `src/store/flows/` does not exist.
- A journey is added to an app that has the engine.
- A reader asks what an engine action does.

The engine is six files in `files/store/flows/`. Copy the folder to `src/store/flows/`. Do not write an engine from a description.

## The eight actions

Each action carries the `flowId` it is for. They are defined one time, in `flows.actions.ts`.

| Action | Kind | Effect |
|---|---|---|
| `flowStart({ flowId, entity? })` | stored | A new run: `status` is `active`, `currentStep` is the first step, `data` is empty, `entity` is set. |
| `flowSetCurrent({ flowId, step })` | stored | Sets `currentStep`. Nothing else moves a run after its start. |
| `setStepData({ flowId, step, patch })` | stored | Merges `patch` into the data of `step`. |
| `flowDone({ flowId })` | stored | `status` becomes `completed`. `currentStep` stays. |
| `flowCancel({ flowId })` | stored | `status` becomes `cancelled`. `currentStep` stays. |
| `flowNext({ flowId })` | request | Nothing. The brain of the journey decides. |
| `flowBack({ flowId })` | request | Nothing. The brain of the journey decides. |
| `flowGoto({ flowId, step })` | request | Nothing. The brain of the journey decides. |

A component or a listener can dispatch a request. A request with no case in the brain does nothing.

`flows.actions.ts` has one more action, `flowsInit`. It is for no single flow and has no `flowId`: it carries the whole `flows` state. Only the shipped restore of local persistence dispatches it. After the restore, the same file asks the brain of each active run for its current step with `flowGoto`.

## Rules

### The engine is copied

**Why:** an engine written from a description differs from the tested one in small ways, and the tests of one journey do not find them.
**Rule:** `src/store/flows/` holds the six files of `files/store/flows/` with no change, except the `initialState` literal in `flows.reducer.ts`.
**Check:** `FLOWS-H-ENGINE-EDITED`
**Code:** `files/store/flows/` — copy the folder; change only the entries of `initialState`.

### A flow is declared literally

**Why:** a reader finds each journey of the app and its steps in one place; a function that builds the declaration hides them.
**Rule:** each flow is one literal entry of `initialState` in `flows.reducer.ts`: its id in `items`, and in `byId` the record `{ status: 'idle', steps: uniqueSteps([...]), currentStep: null, data: {}, entity: null }`.
**Check:** `FLOWS-M-GENERATED-FLOWS`
**Code:** `files/store/flows/flows.reducer.ts` — replace the three entries with the flows of the app.

### A step is an id

**Why:** a step list that also holds transitions or components is a second place that decides, next to the brain.
**Rule:** `steps` is an array of strings. One step is one milestone of the journey; the step component shows the screen that fits the data of the step.
**Check:** the type `FlowInstance` in `types.ts` permits nothing else.
**Code:** `examples/store/troubleshoot/types.ts` — the `STEP` map names the declared steps for the feature; change the flow id and the names.

### The engine holds no listener

**Why:** a listener in the engine moves each journey the same way, so the special case of one journey breaks the others.
**Rule:** `src/store/flows/` holds no listener that a project writes. In an app with local persistence on, it has one shipped listener file, `flows.listener.ts`: the restore.
**Check:** `FLOWS-M-FAT-ENGINE-LISTENER`
**Code:** `examples/store/cleanup/cleanup.listener.ts` — a journey that moves in the declared order has this brain; copy it.

### Each write of step data names its step

**Why:** a result that arrives late and is written "to the current step" lands in the data of a different step.
**Rule:** each `setStepData` has `step`.
**Check:** the payload type requires `step`; `tsc` fails without it.
**Code:** `files/store/flows/flows.hooks.ts` — `useFlowStep(flowId, step).setData(patch)` names the step for a component.

### A reader asks the status, not the step

**Why:** `flowDone` and `flowCancel` leave `currentStep` on the last step, so a reader of `currentStep` shows a step of a run that ended.
**Rule:** code that asks "is the run in progress" or "is the run finished" reads `status`.
**Check:** `FLOWS-H-DONE-BY-CURRENTSTEP`
**Code:** `files/components/FlowHost/FlowHost.tsx` — it shows the steps only while `status` is `active`.

## Selectors and hooks

`flows.selectors.ts`: `selectFlow`, `selectCurrentStep`, `selectFlowStatus`, `selectIsCurrentStep`, `selectStepData`, `selectFlowEntity`, `selectStepIndex`, `selectStepCount`.

`flows.hooks.ts`: `useFlow(flowId)` for a host or a header; `useFlowStep(flowId, step)` for a step component.

`flows.helpers.ts`: `uniqueSteps` for the declaration; `stepIndex`, `nextStep`, `prevStep` for a brain.

## A run survives a refresh

A run comes back after a refresh only in an app with local persistence on. The rule is in [journey-address.md → A run comes back after a refresh only with local persistence on](journey-address.md#a-run-comes-back-after-a-refresh-only-with-local-persistence-on).
