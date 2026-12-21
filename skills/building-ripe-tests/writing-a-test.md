# Writing a Test

## When to read this

- A project needs its test harness.
- A test needs a store, a mock or a wait.
- A test asserts an action or a report.
- A new test file needs a name and a folder.

The rules here are for each kind of test. The rules of one kind are in [kinds-of-test.md](kinds-of-test.md) and [component-tests.md](component-tests.md).

## Rules

### A test makes its store with the shipped `makeTestHarness`

**Why:** see why 1. A store that a test builds by hand has its own reducer map and its own middleware. It can differ from the store of the app, and then the test proves nothing about the app.
**Rule:** copy `files/store/__tests__/makeTestHarness.ts` to `src/store/__tests__/makeTestHarness.ts` with no change. Each test makes its store with `makeTestHarness(listeners, { preloadedState })`, or with `makeJourneyHarness` of `building-ripe-flows`, which calls it. The harness uses the reducer map of the app and registers each listener with `makeListenerMiddleware`, the function of the app. It gives `store`, `dispatched` (each action, in the order of the dispatches) and `router` (a memory router; a listener moves it, and the test reads it). No test calls `configureStore` or `combineReducers`. A branch that the preloaded state does not give keeps its `initialState`.
**Check:** `TEST-M-HAND-ROLLED-STORE`; `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the helper `start`.
**Code:** `files/store/__tests__/makeTestHarness.ts`.

### Each test file is in a `__tests__/` folder next to the file that it tests

**Why:** a test file between the source files makes each list of the folder twice as long. A helper file that the tests of one feature share becomes a second, smaller test harness that nobody copies.
**Rule:** the folders and the names are in the table below. The rule for a store branch is in [building-ripe-store → testing.md](../building-ripe-store/testing.md#tests-are-in-__tests__-next-to-the-code-that-they-test). The four helper files are in `src/store/__tests__/` and are shipped: `makeTestHarness.ts` (this skill), `settle.ts` (`building-ripe-store`), `flowsWith.ts` and `journeyHarness.ts` (`building-ripe-flows`). A helper that one test file needs, such as `start`, `on`, `send` or `deferred`, is a function in that test file. No file has the name `*.test-utils.ts`.
**Check:** `TEST-L-TEST-UTILS-FILE`, `ORG-M-TEST-COLOCATION`
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — `start`, `deferred`; `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — `on`, `send`.

| The tested file | The test file |
|---|---|
| `src/store/<feature>/<feature>.reducer.ts` | `src/store/<feature>/__tests__/<feature>.reducer.test.ts` |
| `src/store/<feature>/<feature>.listener.ts` | `src/store/<feature>/__tests__/<feature>.listener.test.ts`, and one file for each part that is too large: `<feature>.<part>.test.ts` |
| `src/store/<feature>/<feature>.<part>.listener.ts` | `src/store/<feature>/__tests__/<feature>.<part>.test.ts` |
| `src/store/<feature>/<feature>.selectors.ts` | `src/store/<feature>/__tests__/<feature>.selectors.test.ts` |
| `src/store/<feature>/api/<function>.ts` | `src/store/<feature>/api/__tests__/<function>.test.ts` |
| `src/lib/utils/<feature>/<function>.ts` | `src/lib/utils/<feature>/__tests__/<function>.test.ts` |
| `src/lib/modules/<module>/<module>.ts` | `src/lib/modules/<module>/__tests__/<module>.test.ts` |
| `src/components/<Component>/<Component>.tsx` | `src/components/<Component>/__tests__/<Component>.test.tsx` |
| The components of a journey | `src/components/__tests__/<journey>.test.tsx` |

### A store test replaces with a mock only the `api/` files

**Why:** see why 2. A mock of a selector, an action, a reducer or a listener removes the code that the test must prove. The test then passes while the app does not work.
**Rule:** a test of a listener, a reducer, a selector or a journey has `vi.mock` only for `api/` files (of its own branch or of a different branch). Only a test of `src/store/monitoring/` or of `src/store/listener.ts` mocks `@/shared/api/monitoring`. An `api/` function test stubs `fetch`, or mocks the service module that the function calls: [kinds-of-test.md](kinds-of-test.md#an-api-function-test-stubs-fetch-with-vistubglobal). A component test also mocks the service module that the component attaches to the page: [component-tests.md](component-tests.md#a-component-test-replaces-the-service-module-that-the-component-attaches-to-the-page).
**Check:** `TEST-M-MOCK-INSIDE-APP`; `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the `vi.mock` lines.
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the `vi.mock` lines.

### A mock is a `vi.fn()` in the factory of `vi.mock`, and the test reads it with `vi.mocked`

**Why:** a mock object that is made outside the factory needs `vi.hoisted`, and a cast or a partial object hides the time when the mock stops agreeing with the type of the real function.
**Rule:** each mocked file has one line: `vi.mock('<path>', () => ({ <name>: vi.fn() }))`, with each name that the code under test imports. The test imports the real name from the real path, and gives an answer with `vi.mocked(<name>).mockResolvedValue(...)`, `mockRejectedValue(...)` or `mockReturnValue(...)`. The `beforeEach` of the file clears the mocks and gives each mock its default answer. No test has `vi.hoisted`, and no test double has a cast (`as`, other than `as const`).
**Check:** `TEST-L-HOISTED-MOCK`, `TEST-M-CAST-DOUBLE`
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — the `vi.mock` lines and the `beforeEach`.

### A test imports the `listener` array of a listener file, with a static `import`

**Why:** a listener holds no state of its own: its state is in the store, and each test makes a new store. So a test needs no new copy of the module. A test that imports a helper of a listener file proves the helper, and not the entry that the app runs.
**Rule:** a test imports `listener` from a listener file, with a static `import` at the top of the file. It can rename it: `import { listener as brain } from '../capture.listener';`. It imports no other name from a listener file. No test calls `vi.resetModules()` or a dynamic `await import(...)`. A computation that needs its own test is a pure function in `src/lib/utils/`: [kinds-of-test.md](kinds-of-test.md#a-pure-function-test-is-one-call-for-each-case-with-no-store-and-no-mock).
**Check:** `TEST-L-MODULE-RELOAD`, `TEST-L-IMPLEMENTATION-LEAK`
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — `import { listener } from '../devices.listener';`; `building-ripe-flows` → `examples/store/capture/__tests__/capture.refresh.test.ts` — the three renamed listener imports.

### A test sets each wait of the state to 0

**Why:** see why 3. A test that waits for a time is slow, and it fails on a slow machine. A test that waits with fake timers must know each timer of the code.
**Rule:** a wait that a listener reads from the state, such as the wait after a typed character, is 0 in the preloaded state of the test. After a dispatch that starts async work, the test has `await settle();`: the rule is in [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md#a-test-waits-with-settle). No test calls `vi.waitFor`. Only a test of the clock has fake timers: [kinds-of-test.md](kinds-of-test.md#only-the-test-of-the-clock-has-fake-timers).
**Check:** `TEST-L-WAIT-FOR`; `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "characters that come one after the other give one request, for the last text".
**Code:** `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — `searchWaitMs: 0` in `start`; `building-ripe-store` → `files/store/__tests__/settle.ts`.

### A test asserts an action with exact equality or with `.match`

**Why:** a string of an action type stays the same when the payload changes. An assert on the string passes when the action has the wrong payload.
**Rule:** a test compares the dispatched actions with the actions that the action creators make: `expect(harness.dispatched).toEqual([flowNext({ flowId })])`. It finds the actions of one kind with the action creator: `harness.dispatched.filter(fetchDevicesSuccess.match)`, or `action.type === <creator>.type`. No assert compares an action type with a string.
**Check:** `TEST-L-ACTION-TYPE-STRING`; `building-ripe-flows` → `examples/components/CameraPermissionStep/__tests__/CameraPermissionStep.test.tsx` — `a blocked gate shows "Check again", and the tap dispatches the one named request`.
**Code:** `building-ripe-store` → `examples/store/ui/__tests__/ui.listener.test.ts` — "Save sends the rename of the devices branch with the name that the user typed, and closes the dialog"; `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts` — the helper `commits`.

### A failure assert names the exact error

**Why:** `expect.any(Error)` or `expect.anything()` passes when the listener dispatches a different failure, such as a failure of its own code.
**Rule:** a test of a failure makes the error, gives it to the mock, and asserts the failure action with that error: `expect(harness.dispatched).toContainEqual(<verb><Thing>Failure({ failure: thrownFailure('<feature>/<function>', error) }))`. The cases that have a failure test: [building-ripe-store → testing.md](../building-ripe-store/testing.md#each-failure-has-a-test-that-asserts-its-failure-action).
**Check:** `TEST-L-FAILURE-ANY-ERROR`; `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` — "a call that throws dispatches its failure, and the list is marked as failed".
**Code:** the same test: `const error = new Error('fetchDevices: http 500');`.

## Next

- The kinds of test, and the shipped test of each: [kinds-of-test.md](kinds-of-test.md)
- A test of a component: [component-tests.md](component-tests.md)
