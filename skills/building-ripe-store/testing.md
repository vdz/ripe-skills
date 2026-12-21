# The Tests of a Branch

## When to read this

- A branch is at Step 7 of [creating-a-branch.md](creating-a-branch.md).
- A branch must be shown to be complete.

This guide says which tests a branch has. The `building-ripe-tests` skill says how to write each kind.

| A test of | Example |
|---|---|
| A reducer | `examples/store/devices/__tests__/devices.reducer.test.ts` |
| A listener | `examples/store/devices/__tests__/devices.listener.test.ts`, `examples/store/ui/__tests__/ui.listener.test.ts` |
| A listener that waits on a timer | `examples/store/clock/__tests__/clock.listener.test.ts` |
| A selector | `examples/store/devices/__tests__/devices.selectors.test.ts` |
| An `api/` function | `examples/store/devices/api/__tests__/` |
| A pure function | `examples/lib/utils/devices/__tests__/filterDevices.test.ts` |
| A service module | `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts` |

## Rules

### Tests are in `__tests__/`, next to the code that they test

**Why:** a test file between the source files makes each list of the folder twice as long.
**Rule:** the tests of a branch are in `src/store/<feature>/__tests__/`. The tests of its `api/` functions are in `src/store/<feature>/api/__tests__/`. The file name is the name of the tested file with `.test` before the extension.
**Check:** `TEST-M-REDUCER-NO-TESTS`, `TEST-M-LISTENER-NO-TESTS`
**Code:** `examples/store/devices/`.

### Each reducer case has a test, and the initial state has a test

**Why:** a reducer is a pure function, so a test is one call. A case with no test can assign the wrong field for a long time.
**Rule:** `<feature>.reducer.test.ts` has one test that reads the initial state, and one test for each case. A case with an `if` has one test for each side.
**Check:** `TEST-M-REDUCER-NO-TESTS`
**Code:** `examples/store/devices/__tests__/devices.reducer.test.ts` — "deviceSeen stores the time for a device of the list" and "deviceSeen stores nothing for a device that is not in the list".

### Each listener entry has a test for each of its ends

**Why:** the failure and the refusal are the ends that no person sees while the app works.
**Rule:** `<feature>.listener.test.ts` has, for each entry, one test for the result, one for each failure and one for each refusal. A test starts from `preloadedState` and dispatches an action. It asserts on the state, through the selectors, and on the calls of the `api/` mocks.
**Check:** `TEST-M-LISTENER-NO-TESTS`
**Code:** `examples/store/devices/__tests__/devices.listener.test.ts` — the group "an optimistic rename".

### A listener test uses `makeTestHarness` and mocks only `api/`

**Why:** a store that the test builds by hand can differ from the store of the app, and then the test proves nothing about the app.
**Rule:** the test makes its store with `makeTestHarness(listener, { preloadedState })`. It mocks each `api/` file of the branch with `vi.mock`, and nothing else. No test double has a cast. After a dispatch that starts async work, the test has `await settle();`.
**Check:** `TEST-M-HAND-ROLLED-STORE`, `TEST-M-CAST-DOUBLE`
**Code:** `examples/store/devices/__tests__/devices.listener.test.ts` — the lines before the first group; `files/store/__tests__/settle.ts`.

### Each failure has a test that asserts its failure action

**Why:** a failure action that no test asserts can be removed with no failed test, and then the failure is silent.
**Rule:** for each failure dispatch of the listener, one test makes the error, gives it to the mock, and asserts the failure action with `thrownFailure('<feature>/<function>', error)`. For an answer of the server, the test asserts the failure with the reason of the server. For each `// expected:` line, one test asserts that the entry dispatched nothing.
**Check:** `STORE-M-FAILURE-LOST`; `examples/store/devices/__tests__/devices.listener.test.ts` — "a call that throws dispatches its failure, and the list is marked as failed"; `examples/store/ui/__tests__/ui.listener.test.ts` — "a tap for a device that is not in the list opens nothing".
**Code:** `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a list from the server"; `examples/store/ui/__tests__/ui.listener.test.ts` — the group "a dialog".

### A `createSelector` has a test for its result and for its memory

**Why:** a `createSelector` with a wrong input makes a new array at each call, and the screen still looks correct.
**Rule:** `<feature>.selectors.test.ts` has, for each `createSelector`, one test for the result and one test that two calls on the same state give the same reference. A plain selector that computes has one test for each side of its condition. A plain selector that returns a field needs no test.
**Check:** `TEST-L-SELECTOR-NO-TESTS`
**Code:** `examples/store/devices/__tests__/devices.selectors.test.ts`.

### Each `api/` function has a test for each answer and each throw

**Why:** the `api/` function is the only code that sees the shape of the server, and the listener tests mock it.
**Rule:** `api/__tests__/<function>.test.ts` has one test for the answer in the terms of the app, one for each result that the contract names, and one for each throw: a failure status, a wrong shape.
**Check:** `examples/store/devices/api/__tests__/renameDevice.test.ts` — "returns a result, and does not throw, when another device has the name".
**Code:** `examples/store/devices/api/__tests__/`.
