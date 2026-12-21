---
name: building-ripe-store
description: Creates and modifies Redux store branches following The Ripe Method architecture. Mainly responsible for application business logic. Use when adding or changing application features, adding state management, creating Redux branches, writing actions/reducers/listeners, or building API functions. Covers architectural thinking, store structure, state shape, listeners, and the data flow cycle. For full features requiring both state and UI, pair with building-ripe-components and building-ripe-routing.
---

# Building Ripe Store

A store branch holds the data of one feature and the logic that changes it. Each part has one narrow job. The reducer stores. The listener decides. The `api/` functions talk to the world outside the app. The selectors give the data to the components.

## How to use this skill

The skill has three kinds of content.

| Content | Where | What to do |
|---|---|---|
| A rule | The guides. Each rule has a **Why**, a **Rule**, a **Check** and a **Code** line. | Obey it. A rule changes only with a decision of the owner. |
| Shipped code | `files/` | Copy it to `src/`, same relative path, with no change. |
| Shipped code of local persistence | `files-local-persistence/` | Copy it in the same way, only when the feature is on: [local-persistence.md](local-persistence.md). |
| An example | `examples/`, each file with its tests | Copy the nearest one. Change only the names and the work. |

Where the guides say nothing, the choice is the builder's.

**The nuance mark.** A file of the branch can need a construct that the examples do not use: a timer, `delay`, `cancelActiveListeners`, `fork`, `take`, `condition`, `getOriginalState`, a cast, a lint or type suppression. Put `// NUANCED: <reason>` on the line immediately before it, and report it to the owner. Each mark is a question for the next version of this skill.

The shipped code and the examples need a project that `ripe-init` made: the `Listener` type, `LOADING_STATES`, the `appStarted` action, the `setLocation` bridge, `thrownFailure` of `src/store/failure.ts` and `makeTestHarness`.

## The whys

1. **A reducer stores; a listener decides.** A decision in a reducer does not show in the list of actions: the action says one thing and the state holds a different thing. A decision in a listener is an action that a person can read and a test can assert.
2. **One folder talks to the world outside the app.** A call from a component or a reducer has no report, no fake for a test, and no single place to change when the server changes.
3. **The screen shows the state, and only the state.** No listener can read a value that a component or a module variable holds, and no test can give it.
4. **Each fact has one home.** Two copies of one fact are different after the first write that changes only one of them.
5. **An answer arrives late.** While a call is in flight, the user types, leaves or asks again. An answer that is written with no check puts old data on top of new data.
6. **A failure has two readers.** The user needs a screen that stops its wait. The engineer needs a report. A failure that reaches only one of them is a spinner that does not stop, or a defect that nobody knows.
7. **Data is ready before the screen asks for it.** A list that is prepared when its inputs change is there when the user opens the screen. A list that a component prepares is computed again in each render.
8. **Hard cases are copied, not written.** A wait, a cancel and a restore each have cases that the tests of one branch do not find. The shipped helpers have the tests.

## The files of a branch

```
src/store/types.ts                    from ripe-init: Listener, LOADING_STATES
src/store/store.ts                    from ripe-init: the reducer map and makeStore. One edit for each branch.
src/store/listener.ts                 from ripe-init: the list of listener arrays. One edit for each branch.
src/store/optimistic.ts               shipped: keepBefore
src/store/waits.ts                    shipped: latestRun, eachTick
src/store/__tests__/settle.ts         shipped: the wait of a listener test
src/store/snapshot/                   shipped, only with local persistence on: the action of the restore
src/store/<feature>/
├── types.ts                          the state, the declared sets, one interface for each payload
├── <feature>.actions.ts              the actions
├── <feature>.reducer.ts              initialState, and one case for each action that is stored
├── <feature>.selectors.ts            the selectors
├── <feature>.listener.ts             the decisions and the calls
├── api/<function>.ts                 one file for each call; only the listener calls it
├── api/__tests__/                    one test file for each api function
└── __tests__/                        the tests of the reducer, the listener and the selectors
src/lib/utils/<feature>/              pure functions: a computation that a listener calls
src/lib/modules/<module>/             a service module: an object that stays open, such as a live feed
src/lib/modules/persistence/          shipped, only with local persistence on: the read and the saves of the whole state
src/shared/api/                       api functions that more than one branch calls, such as monitoring
src/config.ts                         from ripe-init: the one file that reads import.meta.env
```

## The examples

Three branches and two helpers are the code for the rules. Each one has its tests.

| Example | Shows |
|---|---|
| `examples/store/devices/` | A list from the server, typed text, an optimistic edit, a filtered list, a refused second request, a live feed, a log with a maximum, the restore of a branch with requests. Also the code of `building-ripe-routing`: a selection from the address, a corrected address, a listener that navigates. |
| `examples/store/ui/` | The theme, the restore of a branch, a dialog with a draft, clean-up after a different branch, a notice with a deadline. |
| `examples/store/clock/` | The one clock of the app. |
| `examples/lib/utils/devices/filterDevices.ts` | A computation as a pure function. |
| `examples/lib/modules/deviceFeed/` | A service module. |

## What to read

| The task | Guide |
|---|---|
| Add a branch from the start, and register it | [creating-a-branch.md](creating-a-branch.md) |
| Decide what the state holds, and in which branch | [state-shape.md](state-shape.md) |
| Name an action; decide what its payload holds | [action-payloads.md](action-payloads.md) |
| Write a listener or a reducer case: a request, a failure, a refusal, typed text, an optimistic edit, a live feed, a clock | [listeners.md](listeners.md) |
| Keep the state after a reload; give a branch its saved state back | [local-persistence.md](local-persistence.md) |
| Call a server, the browser or a device | [api.md](api.md) |
| Read the state in a component or a listener | [selectors.md](selectors.md) |
| Know which tests a branch has | [testing.md](testing.md) |

## The other Ripe skills

- `ripe-init` — makes the project: `src/store/types.ts`, `store.ts`, `listener.ts`, the `app`, `router` and `monitoring` branches, `failure.ts`, the monitoring functions, `makeTestHarness`.
- `building-ripe-components` — a component reads with a selector and dispatches an action. It holds no data of its own.
- `building-ripe-routing` — the `setLocation` bridge, and the listener that asks for the data of a page.
- `building-ripe-flows` — a journey of steps. Its listener, selectors, `api/` functions and reducer are ordinary store parts, so all the rules of this skill apply.
- `building-ripe-tests` — `makeTestHarness` and the shapes of the tests.
- `ripe-audit` — `checklists/store.md` holds the `STORE-*` checks that the **Check** lines name. `scripts/nuance-marks.mjs` is the nuance check.

## Proven on

React 18 and 19, React Router 6 and 7 (`react-router-dom`), Redux Toolkit 2, React Redux 9. Each shipped file and each example is type-checked, linted and tested in the proof app of this package, on each of the four combinations of React and React Router.
