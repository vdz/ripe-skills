---
name: building-ripe-flows
description: Builds sequential user journeys — wizards, diagnostics, eligibility/trade-in flows — on The Ripe Method's flow engine. Use when creating a flow feature, adding steps, writing the brain listener that decides transitions, keeping the answers of a journey, adding gates or preconditions, composing sub-flows, giving steps URLs, making a journey survive a refresh, testing a flow, or renovating a legacy config-driven wizard into code. Builds on building-ripe-store and building-ripe-components; pair with building-ripe-tests for flow tests.
---

# Building Ripe Flows

A flow is a journey through an ordered list of steps: a wizard, a diagnostic, an eligibility check. All journeys of an app run on one small engine. Each journey is code: one declaration, one listener, and one component for each step.

## How to use this skill

The skill has three kinds of content.

| Content | Where | What to do |
|---|---|---|
| A rule | The guides. Each rule has a **Why**, a **Rule**, a **Check** and a **Code** line. | Obey it. A rule changes only with a decision of the owner. |
| Shipped code | `files/` | Copy it to `src/`, same relative path, with no change. |
| Shipped code of local persistence | `files-local-persistence/` | Copy it in the same way, only when the app has local persistence on. |
| An example | `examples/`, each file with its tests | Copy the nearest one. Change only the names and the work. |

Where the guides say nothing, the choice is the builder's.

**The nuance mark.** A file of the feature can need a construct that the examples do not use: a hook that is not a store hook or a flow hook, a timer, a cast, `cancelActiveListeners`, `fork`, `take`, `condition`, `getOriginalState`, a lint or type suppression, a history move. Put `// NUANCED: <reason>` on the line immediately before it, and report it to the owner. Each mark is a question for the next version of this skill.

The shipped code needs a project that `ripe-init` made: the `setLocation` bridge, `thrownFailure` of `src/store/failure.ts`, the `Listener` type and `makeTestHarness`.

## The whys

1. **One place moves a journey.** Two writers of the current step can show the user a step the journey did not reach. Thus only the listener of the journey (the brain) commits a move; all other code asks.
2. **A step is entered more than one time.** A refresh, a retry and Back each arrive on a step again. Work that is safe only the first time breaks for these users.
3. **The user leaves while work is in flight.** A result that lands after the user left belongs to a run that is gone.
4. **The address is a request.** A URL that moves the journey by itself lets a typed link skip a step.
5. **Hard cases are copied, not written.** The address, the gate and the engine have many cases that one journey's tests do not find. The shipped code has the tests.
6. **A component shows; it does not decide.** A decision in a component can be reached only by a render.

## The eight engine actions

Each action has a `flowId`. They are defined one time, in `src/store/flows/flows.actions.ts`.

| Action | Kind | Effect |
|---|---|---|
| `flowStart({ flowId, entity? })` | stored | A new run on the first step, with empty data. |
| `flowSetCurrent({ flowId, step })` | stored | Sets the current step. Only the brain dispatches it. |
| `setStepData({ flowId, step, patch })` | stored | Merges `patch` into the data of `step`. |
| `flowDone({ flowId })` | stored | The status becomes `completed`. Only the brain dispatches it. |
| `flowCancel({ flowId })` | stored | The status becomes `cancelled`. |
| `flowNext`, `flowBack`, `flowGoto` | request | Nothing. The brain decides. |

## The files of a journey

```
src/store/flows/                      shipped: the engine. One edit: the initialState literal declares each flow.
src/store/journey/                    shipped: guards, address, gate.
src/store/<feature>/
├── types.ts                          the flow id and the STEP map
├── <feature>.actions.ts              the named requests
├── <feature>.selectors.ts            one typed selector for each stored value
├── <feature>.listener.ts             the brain, the entries, the named requests
├── <feature>.address.listener.ts     only for a journey that a route shows
├── <feature>.reducer.ts              only when the feature keeps data of its own
└── api/<function>.ts                 the I/O; only the listener calls it
src/lib/utils/<feature>/              the decisions, as pure functions; the path file
src/components/<Feature>/             the host: ProgressHeader, FlowHost with the steps, the result
src/components/<Step>Step/            one component for each step
```

## What to read

| The task | Guide |
|---|---|
| Build a journey from the start | [creating-a-flow.md](creating-a-flow.md) |
| Add the engine; declare a flow; find what an action does | [engine.md](engine.md) |
| Write the listener: moves, work on entry, buttons that do work, retry, Back, a child journey | [the-brain-listener.md](the-brain-listener.md) |
| Give each step a URL; Back, Forward, refresh; a journey about one entity | [journey-address.md](journey-address.md) |
| Add a precondition: a permission, a device, a network | [gates-and-preflight.md](gates-and-preflight.md) |
| Decide where a value is kept | [flow-state-model.md](flow-state-model.md) |
| Write the host and the step components | [flow-components.md](flow-components.md) |
| Write the tests | [flow-tests.md](flow-tests.md) |
| Convert a legacy wizard that a config document drives | [renovating-a-flow.md](renovating-a-flow.md) |

## The other Ripe skills

- `building-ripe-store` — the listener, the selectors, the `api/` functions and the reducer of a feature are ordinary store parts. All its rules apply.
- `building-ripe-components` — a step component is an ordinary component. All its rules apply.
- `building-ripe-routing` — the route of a journey and the `setLocation` bridge.
- `building-ripe-tests` — `makeTestHarness` and the general test shapes.
- `ripe-audit` — `checklists/flows.md` holds the `FLOWS-*` checks that the **Check** lines name.

## Proven on

React 18 and 19, React Router 6 and 7 (`react-router-dom`), Redux Toolkit 2, React Redux 9. Each shipped file and each example is type-checked, linted and tested in the proof app of this package, on each of the four combinations of React and React Router.
