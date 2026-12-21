# PROJECT_NAME

{One paragraph: what the app does, and who uses it.}

## The Ripe Method

This project is built with the Ripe skills. The skills hold the rules. This file holds no rule. Before you write code, read the skill of the task.

| Task | Read |
|---|---|
| A feature: state, actions, a reducer, a listener, an `api/` function | `building-ripe-store` → `creating-a-branch.md` |
| A journey of steps | `building-ripe-flows` → `creating-a-flow.md` |
| A component or a style | `building-ripe-components` |
| An address, a page, a move between pages | `building-ripe-routing` |
| A test | `building-ripe-tests` |
| A review before a merge | `ripe-audit` |
| A report on the state of the project | `ripe-overview` |

## The whys

1. **A reducer stores; a listener decides.** A decision in a listener is an action that a person can read and a test can assert.
2. **One folder talks to the world outside the app.** Each call is a function in an `api/` folder, and only a listener calls it.
3. **The screen shows the state, and only the state.** A component reads the store and dispatches actions. It holds no value and makes no decision.
4. **Each fact has one home.** Two copies of one fact are different after the first write that changes only one of them.
5. **The address is an input.** A listener reads a change of the address and updates the state. The state is the source of the screen.
6. **Hard cases are copied, not written.** A file that a skill ships is copied with no change.

## The files

```
src/
├── main.tsx                  the boot file: the router, the store, appStarted, the first render
├── config.ts                 the one file that reads import.meta.env
├── router/                   router.ts (createAppRouter), routes.tsx (the addresses), types.ts
├── components/               one folder for each component; App gives the location to the store
├── hooks/                    shipped hooks; comes with the flow engine
├── assets/locales/           the text of the screens: en.ts, and text / fill in index.ts
├── assets/styles/            tokens.css, localProperties.ts
├── lib/utils/<feature>/      pure functions that a listener calls
├── lib/modules/<module>/     a service module: an object that stays open. monitoring is the report seam
├── lib/modules/persistence/  shipped, only with local persistence on
├── shared/api/               api functions that more than one branch calls; monitoring.ts
└── store/
    ├── store.ts              the reducer map and makeStore. One edit for each branch
    ├── listener.ts           the list of listener arrays. One edit for each branch
    ├── types.ts              Listener, LOADING_STATES
    ├── optimistic.ts         shipped: keepBefore
    ├── waits.ts              shipped: latestRun, eachTick
    ├── __tests__/            shipped: makeTestHarness, settle
    ├── app/                  appStarted, appLoaded
    ├── router/               the last location: setLocation
    ├── monitoring/           a listener with no state: the route, the flow and the step of each report
    ├── <feature>/            a branch: types, actions, reducer, selectors, listener, api/, __tests__/
    ├── flows/                shipped with the flow engine
    ├── journey/              shipped with the flow engine: the address and the gate of a journey
    └── snapshot/             shipped, only with local persistence on
scripts/nuance-marks.mjs      the nuance check
docs/decisions.md             the decision log
```

## Commands

```
npm install
npm run dev          the dev server
npm run typecheck
npm run lint         in a monorepo, run the lint from the root: the CI does
npm test
npm run nuance       finds each nuanced construct that has no mark
```

A task is done when the type check, the lint, the tests and the nuance check pass.

## Documents

- **Plan:** {the path of the plan, or "none"}
- **Tasks:** {`PROGRESS.md`, or the issue tracker. Name the one that has authority}
- **Done tasks:** `TASK-ARCHIVE.md`
- **Decisions:** `docs/decisions.md`. Write each decision that the code does not show, in the form that the file gives.
- **Glossary:** `CONTEXT.md`

## Ripe deviations

The places where this project does not follow a Ripe skill, by decision. `ripe-audit` reads this section. It marks a finding that agrees with an entry as `(Skip)`, and it reports code that no longer agrees with its entry.

{None yet. One line for each deviation: the rule or the audit id, what this project does, where, and why.}

## Backend contracts

{The endpoints, the signing, the log format. The backend team owns them. Remove this section when the app has no backend.}
