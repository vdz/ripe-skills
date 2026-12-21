# The Tests of a Journey

## When to read this

- A journey needs its first test.
- A test must wait for a listener.
- A test must start from the middle of a run.
- A journey with an address needs tests for Back, Forward and refresh.

The general test shapes are in `building-ripe-tests`: `makeTestHarness`, reducer tests, selector tests, component tests. This guide adds only what a journey needs.

Two helpers are shipped in `files/store/__tests__/`. `settle()` is shipped by `building-ripe-store`, in its `files/store/__tests__/`. Copy the three with no change.

| Helper | Job |
|---|---|
| `settle()` | Waits until the listeners that an action started have finished. |
| `flowsWith(flowId, patch)` | Preloaded state: one declared flow is as `patch` says. |
| `makeJourneyHarness(listeners, options)` | A harness with a router that has a history: `go`, `back`, `send`, `load`, `at`, `key`, `reported`. |

Each example is shipped with its tests. Copy the test file with the file it proves, and change the same names in the two.

| The journey has | Copy |
|---|---|
| Steps in the declared order | `examples/store/cleanup/__tests__/cleanup.listener.test.ts` |
| A brain that chooses, an entry check, a retry, a child | `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` |
| An address | `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts` |
| An entity in its address | `examples/store/capture/__tests__/capture.address.test.ts` |
| A gate, or a device that a step opens | `examples/store/capture/__tests__/capture.gate.test.ts` |
| A refresh, in an app with local persistence on | `examples/store/capture/__tests__/capture.refresh.test.ts` |
| A decision function | `examples/lib/utils/troubleshoot/__tests__/decide.test.ts` |
| One step component | `examples/components/<Step>/__tests__/<Step>.test.tsx` |
| A journey on the screen | `examples/components/__tests__/captureJourney.test.tsx`, `troubleshootJourney.test.tsx` |

## Rules

### A journey test uses the real listeners

**Why:** a test that calls an effect directly, or mocks the brain, passes while the listeners together do not work.
**Rule:** a journey test builds a store with `makeTestHarness` and the listener arrays of the journey (and of its child). It mocks only the `api/` functions and the monitoring functions. It dispatches the actions a user causes and asserts on the state of the flow.
**Check:** the top of `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts`: the `vi.mock` lines name only `api/` functions and monitoring.
**Code:** the same file — the helper `on(step, data)`.

### A test waits with `settle()`

**Why:** a fixed number of `await Promise.resolve()` breaks when a listener gets one more `await`.
**Rule:** after a dispatch that starts async work, the test has `await settle();`. Work that waits on a mocked `api/` function needs the mock resolved first.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "a result that lands after the user left the step is dropped" resolves the mock by hand, then settles.
**Code:** `building-ripe-store` → `files/store/__tests__/settle.ts`.

### A test that starts in the middle of a run uses `flowsWith`

**Why:** a test that walks all earlier steps to reach its step fails when an earlier step changes.
**Rule:** the preloaded state of the test is `flowsWith(flowId, { status: 'active', currentStep, data })`. The other flows stay as declared.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the helper `on`.
**Code:** `files/store/__tests__/flowsWith.ts`.

### Each entry effect has a test that enters the step two times

**Why:** a refresh, a retry and Back each enter a step again; an effect that works one time passes each test that arrives one time.
**Rule:** for each entry effect, the tests have one case that arrives a second time while the first work is in flight, and one case in which the result lands after the user left.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "a second arrival while the first check is in flight replaces it: one result is written", "a result that lands after the user left the step is dropped".
**Code:** the same two tests; change the step and the `api/` function.

### A named request that does work has a test for the second tap and for the failure

**Why:** the second tap and the failure are the two cases a manual test does not reach.
**Rule:** for each named request that awaits, the tests have: the result is stored and the journey moves; a second tap while the work is in flight does nothing; a failure is reported and stored, and the step stays; the request from a different step does nothing. When a server runs the work, the tests also have: an arrival with a saved id joins that work and starts none; a refresh during the work joins that work and starts none.
**Check:** `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the group "work that the server runs: the update"; `examples/store/troubleshoot/__tests__/troubleshoot.refresh.test.ts`.
**Code:** the same group and the same file.

### A journey with an address has the address tests

**Why:** Back, Forward, a typed address and a refresh are where a journey with an address breaks, and no step test reaches them.
**Rule:** a journey with an address copies `troubleshoot.address.test.ts` and keeps each group: "the start of the journey", "moves inside the journey", "the end of the journey", "a refresh and a cold link". It changes the flow id, the step names and the paths.
**Check:** the four groups are in the test file of the journey.
**Code:** `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts`; `files/store/__tests__/journeyHarness.ts`.

### A step component test asserts one action for each tap

**Why:** the rule "one tap, one action" breaks with no error in the app; only a count of the dispatched actions shows it.
**Rule:** a step component test renders the step over `flowsWith(...)` state and has, for each button, one case that taps it and asserts the one action. It has one case in which the run is on a different step and the component shows nothing.
**Check:** each `examples/components/<Step>/__tests__/<Step>.test.tsx`.
**Code:** `examples/components/BatteryStep/__tests__/BatteryStep.test.tsx`.
