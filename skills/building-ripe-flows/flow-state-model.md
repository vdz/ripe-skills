# The State of a Journey

## When to read this

- A step must keep an answer or a result.
- A component or a listener must read a value of a step.
- A feature has a value that is not the result of a step.

A run has one record: `flows.byId[flowId] = { status, steps, currentStep, data, entity }`. `data` holds one object for each step: `data[step]`.

## Rules

### The result of a step is in the data of the step

**Why:** the brain decides the next step from the answers; answers in a second place can differ from the run they belong to.
**Rule:** an answer of the user and a result of a check are written with `setStepData({ flowId, step, patch })` and read from `data[step]`. `flowStart` clears `data`, so a new run starts with no answers.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.reducer.test.ts` — "a new run clears the step data and leaves the state of the feature".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — `triageSubmitRequested` writes; the `flowNext` effect reads.

### Each stored value has one typed selector

**Why:** step data is stored as `unknown`; a reader that casts gets a wrong type with no error when the value is missing or old.
**Rule:** `<feature>.selectors.ts` has one selector for each value of each step. The selector checks the type and returns the value, or `null` (or `false` for a flag). Each component and each listener reads the value through this selector. No reader casts.
**Check:** `tsc` and the lint rule against `as`; `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the group "typed step data".
**Code:** `examples/store/troubleshoot/troubleshoot.selectors.ts`.

### A value that can be computed is a selector

**Why:** a stored copy of a computed value is old when its inputs change.
**Rule:** a report, a total or the screen of a step is a selector over the step data. A selector that builds a new object or array uses `createSelector`.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "the report gathers one value from each step, and is the same object until the data changes".
**Code:** `examples/store/troubleshoot/troubleshoot.selectors.ts` — `selectReport`, `selectBatteryScreen`.

### A step with no value at arrival gets its value from its entry effect

**Why:** `flowStart` clears `data`, so a value that is put in the declaration is gone after the first run.
**Rule:** the declaration of a flow has `data: {}`. A step that needs a value when the user arrives has an entry effect that writes it.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the group "entry: the connectivity check".
**Code:** `examples/store/troubleshoot/troubleshoot.listener.ts` — the entry of the `connectivity` step.

### The id of the entity is on the flow

**Why:** an id that is in the data of a step can be overwritten by that step, and each reader must know which step holds it.
**Rule:** a journey about one entity gets the id from `flowStart({ flowId, entity })` and reads it with `selectFlowEntity`.
**Check:** `examples/store/capture/__tests__/capture.address.test.ts` — the group "a journey about one entity".
**Code:** `examples/store/capture/capture.listener.ts` — `photoTakeRequested`.

### A flow has one run

**Why:** the record of a flow holds one run. A start for a second entity replaces the run and the data of its steps, and the work of the first run goes on with no screen that shows it.
**Rule:** a flow id has one run at a time. `flowStart` replaces the run: it clears `data` and stores the new `entity`. The app ends the run in progress, with `flowDone` or `flowCancel`, before it offers a start for a different entity. A value that must stay after the run is in the branch of the feature.
**Check:** `examples/store/capture/__tests__/capture.address.test.ts` — "an address of another device starts a new run about that device, at the first step".
**Code:** `files/store/journey/address.ts` — `applyAddress`, the line with `address.entity !== flow.entity`.

### The state of the feature does not move the journey

**Why:** a journey that moves when a second branch changes has two places that decide, and its tests do not show the second one.
**Rule:** a feature can keep its own data or context in its own store branch, written as an ordinary branch of the store skill. Its reducer can handle the actions of the steps. That state is not step data: `flowStart` does not clear it, and it does not replace the answer in `data[step]`. The run changes only through the eight engine actions.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.reducer.test.ts` — "the state of the feature does not move the journey: with no answer in the step data, Next is refused".
**Code:** `examples/store/troubleshoot/troubleshoot.reducer.ts` — `lastSymptom`; `examples/components/TriageStep/TriageStep.tsx` reads it.

## Where a value goes

| The value | Its place |
|---|---|
| An answer of the user in a step | `data[step]`, through `setStepData`. |
| The result of a check or of work in a step | `data[step]`, through `setStepData`. |
| "The work is in flight", "the work failed" | `data[step]`, as a flag. |
| A value computed from the answers | A selector. |
| The id of the entity of the run | `entity` of the flow. |
| A value that stays after the run, or that belongs to the feature and not to a step | The branch of the feature. |
