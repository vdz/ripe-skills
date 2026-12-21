---
name: building-ripe-tests
description: Writes and modifies tests for Ripe codebases — reducer tests, listener tests via makeTestHarness, selector tests, api function and service module tests, journey tests, and behaviour-level component tests with React Testing Library. Use when adding tests for a new branch, testing a listener (hydration, debounce, error handling, optimistic rollback), testing a reducer transition, testing a selector, or asserting component dispatch/selector behaviour. Triggers on "write a test", "test this listener", "harness", "makeTestHarness", "fireEvent", "RTL", "Vitest", "test coverage for X". For the general red-green-refactor loop see the `tdd` skill — this skill is about what a Ripe test *looks like*, not when to write one.
---

# Building Ripe Tests

A Ripe test proves the app with its real store. The test gives a state, dispatches an action, and reads the state, the actions and the calls to the world outside the app. This skill is the index of the kinds of test. It also holds the rules that no other skill holds: the harness, the mocks, the waits, the names and places of the files, and the component tests.

## How to use this skill

The skill has three kinds of content.

| Content | Where | What to do |
|---|---|---|
| A rule | The guides. Each rule has a **Why**, a **Rule**, a **Check** and a **Code** line. | Obey it. A rule changes only with a decision of the owner. |
| Shipped code | `files/` | Copy it to `src/`, same relative path, with no change. |
| An example | The shipped tests of `building-ripe-store` and `building-ripe-flows` | Copy the nearest one. Change only the names and the cases. |

Where the guides say nothing, the choice is the builder's.

The shipped code needs a project that `ripe-init` made: the `reducer` map in `src/store/store.ts`, `makeListenerMiddleware` in `src/store/listener.ts`, the `Listener` and `ListenerExtra` types, and the `AppRouter` type.

## The whys

1. **A test uses the real store.** A store, a selector or a listener that the test makes by hand can differ from the app. Then the test passes while the app fails.
2. **A test replaces only the edge of the app.** The `api/` files and the service modules talk to the world outside the app, so a test replaces them. A mock of any other file removes the code that the test must prove.
3. **A test does not wait for real time.** A wait for time is slow, and it fails on a slow machine. A test sets each wait to 0 and waits with `settle()`.
4. **A pure part needs no store.** A reducer and a pure function get their input and give their result. Their test is one call for each case.
5. **An answer arrives late.** The tests of a late answer hold the answer, change the input, and then give the answer.

## The files

```
src/store/__tests__/makeTestHarness.ts      shipped by this skill: the store of a test
src/store/__tests__/settle.ts               shipped by building-ripe-store: the wait after a dispatch
src/store/__tests__/flowsWith.ts            shipped by building-ripe-flows: the state of one flow in the middle of a run
src/store/__tests__/journeyHarness.ts       shipped by building-ripe-flows: a harness with a history, for the address tests
src/store/<feature>/__tests__/              the tests of the reducer, the listener and the selectors
src/store/<feature>/api/__tests__/          one test file for each api function
src/lib/utils/<feature>/__tests__/          the tests of the pure functions
src/lib/modules/<module>/__tests__/         the test of a service module
src/components/<Component>/__tests__/       the test of a plain component
src/components/__tests__/                   one test file for each journey
```

## The examples

Each kind of test has a shipped test. The paths start at the skill that holds the test.

| A test of | The shipped test | The rule |
|---|---|---|
| A reducer | `building-ripe-store` → `examples/store/devices/__tests__/devices.reducer.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-reducer-test-calls-the-reducer-with-a-state-and-an-action-and-reads-the-state) |
| A listener | `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-listener-test-dispatches-an-action-into-the-harness-and-reads-the-state-the-actions-and-the-mocks) |
| A selector, with its memory | `building-ripe-store` → `examples/store/devices/__tests__/devices.selectors.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-selector-test-dispatches-into-a-harness-with-no-listeners-and-reads-the-selector-two-times) |
| An `api/` function | `building-ripe-store` → `examples/store/devices/api/__tests__/` | [kinds-of-test.md](kinds-of-test.md#an-api-function-test-stubs-fetch-with-vistubglobal) |
| A service module | `building-ripe-store` → `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-service-module-test-replaces-the-object-of-the-browser-with-a-fake-class) |
| A pure function, a decision | `building-ripe-store` → `examples/lib/utils/devices/__tests__/filterDevices.test.ts`; `building-ripe-flows` → `examples/lib/utils/troubleshoot/__tests__/decide.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-pure-function-test-is-one-call-for-each-case-with-no-store-and-no-mock) |
| A restore | `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts`, the group "local persistence"; `building-ripe-flows` → `examples/store/capture/__tests__/capture.refresh.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-restore-test-gives-the-saved-state-and-asserts-that-no-earlier-request-comes-back) |
| A request in flight | `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts`, the groups "typed text" and "a second request" | [kinds-of-test.md](kinds-of-test.md#an-in-flight-test-holds-the-answer-with-deferred-and-gives-it-after-the-change) |
| A live feed | `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts`, the group "a live feed" | [kinds-of-test.md](kinds-of-test.md#a-live-feed-test-calls-the-callback-that-the-listener-gave-to-the-mock) |
| The clock | `building-ripe-store` → `examples/store/clock/__tests__/clock.listener.test.ts` | [kinds-of-test.md](kinds-of-test.md#only-the-test-of-the-clock-has-fake-timers) |
| The address of a journey | `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.address.test.ts` | [kinds-of-test.md](kinds-of-test.md#a-journey-with-an-address-has-a-test-for-each-move-of-the-browser) |
| A flow declaration | `building-ripe-flows` → `examples/store/troubleshoot/__tests__/troubleshoot.listener.test.ts`, the group "the declaration" | [kinds-of-test.md](kinds-of-test.md#a-flow-declaration-test-compares-the-step-map-with-the-declared-steps) |
| A plain component | `building-ripe-components` → `examples/components/DevicePage/__tests__/DevicePage.test.tsx` | [component-tests.md](component-tests.md#a-plain-component-test-stops-at-the-dispatch-and-is-next-to-its-component) |
| A journey on the screen | `building-ripe-flows` → `examples/components/__tests__/captureJourney.test.tsx`, `troubleshootJourney.test.tsx` | [component-tests.md](component-tests.md#a-journey-test-walks-the-steps-with-the-real-listeners-in-one-file-for-each-journey) |

## What to read

| The task | Guide |
|---|---|
| Add the harness to a project; make a store, a mock or a wait; assert an action or a report; name and place a test file | [writing-a-test.md](writing-a-test.md) |
| Find the kind of a test, its rule and its shipped test | [kinds-of-test.md](kinds-of-test.md) |
| Test a component, or walk a journey on the screen | [component-tests.md](component-tests.md) |
| Know which tests a branch has | [building-ripe-store → testing.md](../building-ripe-store/testing.md) |
| Know which tests a journey has | [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md) |

## The other Ripe skills

- `ripe-init` — makes the project: `store.ts`, `makeListenerMiddleware`, the `router` branch, the monitoring module, and the copy of `makeTestHarness`.
- `building-ripe-store` — says which tests a branch has, ships `settle.ts`, and holds the shipped tests of a branch.
- `building-ripe-flows` — says which tests a journey has, ships `flowsWith.ts` and `journeyHarness.ts`, and holds the shipped tests of a journey and its components.
- `building-ripe-components` — the `data-testid` and the `data-*` attributes that a component test reads.
- `building-ripe-routing` — the `setLocation` bridge that the harness router and the journey harness use.
- `ripe-audit` — `checklists/tests.md` holds the `TEST-*` checks that the **Check** lines name.

## Proven on

Vitest, React Testing Library and jsdom, with React 18 and 19, React Router 6 and 7, Redux Toolkit 2 and React Redux 9. `files/store/__tests__/makeTestHarness.ts` is the same file as the harness of the proof app of this package. Each shipped test that the examples name runs in that proof app, on each of the four combinations of React and React Router.
