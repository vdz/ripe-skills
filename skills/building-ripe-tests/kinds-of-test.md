# The Kinds of Test

## When to read this

- A file needs its first test, and you must know its kind.
- You must find the shipped test to copy.

Each kind has one rule. Where a different skill holds the rule, the rule here is one line and a link. The rules for each kind are in [writing-a-test.md](writing-a-test.md). The tests of a component are in [component-tests.md](component-tests.md).

## Rules

### A reducer test calls the reducer with a state and an action, and reads the state

**Why:** see why 4. A reducer is a pure function, so its test needs no store and no mock.
**Rule:** the cases that have a test are in [building-ripe-store → testing.md](../building-ripe-store/testing.md#each-reducer-case-has-a-test-and-the-initial-state-has-a-test). The test calls `<feature>Reducer(state, action)` with the action that the action creator makes, and compares the new state with `toEqual` or `toBe`. The test of the initial state calls the reducer with `undefined` and an action that no case handles. A test builds its state from `initialState` with the spread operator.
**Check:** `TEST-M-REDUCER-NO-TESTS`; `building-ripe-store` → `examples/store/devices/__tests__/devices.reducer.test.ts` — "starts idle, with no devices and an empty search".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.reducer.test.ts` — the constant `withPhone` and "renameDeviceFailure puts the kept device back and stores the reason".

### A listener test dispatches an action into the harness, and reads the state, the actions and the mocks

**Why:** see why 1. The listener is the code that decides. Only the real listener, in the real store, shows what the app does.
**Rule:** the ends that have a test are in [building-ripe-store → testing.md](../building-ripe-store/testing.md#each-listener-entry-has-a-test-for-each-of-its-ends). The test makes the harness with the `listener` array and the preloaded state, dispatches the action of the user or of the server, and waits with `settle()`. It reads `harness.store.getState()` through the selectors, `harness.dispatched`, the calls of the `api/` mocks and `harness.router.state.location`.
**Check:** `TEST-M-LISTENER-NO-TESTS`; `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "after the add, the address is the page of the new device".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the helper `start` and the group "an optimistic rename".

### A selector test dispatches into a harness with no listeners, and reads the selector two times

**Why:** see why 4. A selector reads the whole state, so its test needs the state of the real reducers.
**Rule:** the cases that have a test are in [building-ripe-store → testing.md](../building-ripe-store/testing.md#a-createselector-has-a-test-for-its-result-and-for-its-memory). The test calls `makeTestHarness()` with no listeners, dispatches the actions that give the state, and calls the selector on `harness.store.getState()`. The memory test calls the selector two times on the same state and asserts the second result with `toBe` against the first.
**Check:** `TEST-L-SELECTOR-NO-TESTS`; `building-ripe-store` → `examples/store/devices/__tests__/devices.selectors.test.ts` — "gives the same array again while the list is the same".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.selectors.test.ts`.

### An `api/` function test stubs `fetch` with `vi.stubGlobal`

**Why:** see why 2. The `api/` function is the only code that reads the answer of the server, and each other test mocks it. Only its own test sees the real shape of the answer.
**Rule:** the cases that have a test are in [building-ripe-store → testing.md](../building-ripe-store/testing.md#each-api-function-has-a-test-for-each-answer-and-each-throw). The test gives the answer with `vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))`, and the `afterEach` removes it with `vi.unstubAllGlobals()`. A throw is asserted with its exact message: `rejects.toThrow('<function>: http 500')`. An `api/` function that calls a service module mocks that module and nothing else.
**Check:** `building-ripe-store` → `examples/store/devices/api/__tests__/addDevice.test.ts` — "throws when the server answers with a failure status"; `building-ripe-store` → `examples/store/devices/api/__tests__/watchDevices.test.ts` — "gives each event in the terms of the app".
**Code:** `building-ripe-store` → `examples/store/devices/api/__tests__/addDevice.test.ts` — the helper `serverAnswers`; `building-ripe-flows` → `examples/store/capture/api/__tests__/takePhoto.test.ts` — the mock of `@/lib/modules/camera`.

### A service module test replaces the object of the browser with a fake class

**Why:** a service module holds an open object of the browser, such as a feed. The test must open, use and close that object, and the test environment does not have it.
**Rule:** the rule for a service module is in [building-ripe-store → api.md](../building-ripe-store/api.md#an-object-that-stays-open-is-a-service-module). The test file declares a fake class of the browser object, gives it with `vi.stubGlobal`, and sends events on it. The test asserts what the module gives to its callbacks, that a second open uses the open object, and that a close removes it.
**Check:** `building-ripe-store` → `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts` — "uses the open feed when it is opened again" and "closes the feed, and a later open makes a new one".
**Code:** `building-ripe-store` → `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts` — the class `FakeEventSource`.

### A pure function test is one call for each case, with no store and no mock

**Why:** a computation in a pure function needs only its input. A test with a store for it is slow and hides the case that fails.
**Rule:** the test calls the function from `src/lib/utils/<feature>/` with each case and compares the result. A table of cases uses `it.each`. A function that gets an array or an object has a test that the input stays as it was.
**Check:** `building-ripe-store` → `examples/lib/utils/devices/__tests__/filterDevices.test.ts` — "leaves the input as it was"; `building-ripe-flows` → `examples/lib/utils/troubleshoot/__tests__/decide.test.ts` — the group "the troubleshoot decisions".
**Code:** the same two files.

### A restore test gives the saved state, and asserts that no earlier request comes back

**Why:** see why 5. A restored branch can hold a request of the earlier visit. That request never ends, and the screen waits for it.
**Rule:** the rules of the restore are in [building-ripe-store → local-persistence.md](../building-ripe-store/local-persistence.md#a-branch-restores-its-own-state) and [No request of an earlier visit comes back](../building-ripe-store/local-persistence.md#no-request-of-an-earlier-visit-comes-back). The test dispatches the restore action with a saved state, and asserts the one action of the branch and its state. A journey test of a refresh makes a second harness, dispatches the restore with the state of the first harness, and loads the address.
**Check:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "the saved state of the branch comes back, and no request of the earlier visit comes back with it"; `building-ripe-store` → `examples/store/ui/__tests__/ui.listener.test.ts` — "the saved state of the branch comes back through one action".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the group "local persistence"; `building-ripe-flows` → `examples/store/capture/__tests__/capture.refresh.test.ts` — the helper `refresh`.

### An in-flight test holds the answer with `deferred()`, and gives it after the change

**Why:** see why 5. An answer that arrives after the user changed the input must not be written. Only a test that controls the time of the answer can show it.
**Rule:** the rule of the listener is in [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#after-an-await-the-effect-asks-the-state-again-before-it-writes). The test file has the helper `deferred()`. The mock returns `deferred().promise`. The test dispatches the change, then calls `resolve`, then waits with `settle()`, and asserts that the old answer is not in the state. The tests of a journey step are in [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md#each-entry-effect-has-a-test-that-enters-the-step-two-times).
**Check:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "an answer for text that the user changed is dropped" and "a second tap while the first add is in flight sends no second call".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the helper `deferred`.

### A live feed test calls the callback that the listener gave to the mock

**Why:** a feed sends events at a time that the app does not choose. The test must send each event itself.
**Rule:** the rule of the listener is in [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#each-event-of-a-live-feed-comes-into-the-store-as-an-action). The test reads the callbacks from `vi.mocked(<watch function>).mock.calls[0]`, calls the event callback with an event, waits with `settle()`, and asserts the state. A message that is not an event goes to the error callback, and the test asserts the failure action.
**Check:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "the feed opens when the user arrives on the list page, and each event comes into the store" and "a message that is not an event dispatches a failure".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a live feed".

### Only the test of the clock has fake timers

**Why:** see why 3. The clock is the one listener that waits for real time, so only its test must move the time. A wait that the state gives is 0 in a test: [writing-a-test.md](writing-a-test.md#a-test-sets-each-wait-of-the-state-to-0).
**Rule:** the rule of the clock is in [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#one-listener-runs-the-clock). The `beforeEach` calls `vi.useFakeTimers()` and `vi.setSystemTime(...)`, and the `afterEach` calls `vi.useRealTimers()`. The test moves the time with `await vi.advanceTimersByTimeAsync(...)`. A test of a deadline does not move the time: it dispatches the tick action with a time.
**Check:** `TEST-L-FAKE-TIMERS`; `building-ripe-store` → `examples/store/clock/__tests__/clock.listener.test.ts` — "stores the new time at each tick".
**Code:** `building-ripe-store` → `examples/store/clock/__tests__/clock.listener.test.ts`; `building-ripe-store` → `examples/store/ui/__tests__/ui.listener.test.ts` — the group "a deadline".

### A journey with an address has a test for each move of the browser

**Why:** Back, Forward, a typed address and a refresh are the moves that no step test reaches.
**Rule:** [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md#a-journey-with-an-address-has-the-address-tests). The test uses `makeJourneyHarness` from `building-ripe-flows`.
**Check:** `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts` — "Back by address: the flow follows the browser to the step behind".
**Code:** `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts`; `building-ripe-flows` → `files/store/__tests__/journeyHarness.ts`.

### A flow declaration test compares the STEP map with the declared steps

**Why:** the brain reads the STEP map, and the engine reads the declaration. When the two have different names or a different order, the journey goes to a step that does not exist.
**Rule:** the rule of the declaration is in [building-ripe-flows → creating-a-flow.md](../building-ripe-flows/creating-a-flow.md). The test compares `Object.values(STEP)` with the `steps` of the flow in the initial state of `flowsReducer`, with `toEqual`.
**Check:** `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — "the STEP map names the declared steps, in the declared order".
**Code:** the same test, and the same test in `building-ripe-flows` → `examples/store/cleanup/__tests__/cleanup.listener.test.ts`.

The walk of a journey through its components is in [component-tests.md](component-tests.md#a-journey-test-walks-the-steps-with-the-real-listeners-in-one-file-for-each-journey).
