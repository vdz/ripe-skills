# The Files of the Scaffold

## When to read this

- Before you change a file that `ripe-init` wrote.
- A person asks why a file of the scaffold is as it is.

Each file is shipped: `files-root/` goes to the root of the project, and `files/` goes to `src/`. The proof app of this package type-checks, lints and tests the same bytes.

## The files that a builder changes

All other files of the scaffold stay as they are.

| File | The change |
|---|---|
| `src/store/store.ts` | One line for each branch: its reducer in the reducer map. |
| `src/store/listener.ts` | One line for each branch that has listeners: its array in `listeners`. When one listener must run before a different listener on the same action, a comment says why. |
| `src/router/routes.tsx` | One child route for each page. |
| `src/assets/locales/en.ts` | One top-level key for each feature. Each word that a screen shows is a field here. |
| `src/assets/styles/tokens.css` | The values of the primitives, when the design gives them. The roles stay. |
| `src/main.tsx` | Two lines, only with local persistence on: `building-ripe-store` → [local-persistence.md](../building-ripe-store/local-persistence.md). |
| `vite.config.ts` | The build id, only with local persistence on: the same guide. |
| `src/lib/modules/monitoring/driver.ts` | One line, when a vendor driver comes in the place of the Console driver. |
| `CLAUDE.md`, `CONTEXT.md`, `PROGRESS.md`, `docs/decisions.md` | The text of the project. |

## The root

| File | Note |
|---|---|
| `package.json` | The versions are those of the proof app. The shipped files also pass with React 18 and with React Router 6. Change a version only when the owner asks. |
| `eslint.config.js` | Three rules that the Ripe skills use: tabs, no type assertion, no unused code. In a monorepo the config of the root is the gate: keep this file only if the root does not lint the app. |
| `vite.config.ts` | The `test` block is the config of Vitest. A test runs in `node`. A test file that needs a DOM starts with `// @vitest-environment jsdom`. |
| `gitignore` | Copy it as `.gitignore`. The package cannot hold a file with that name. |
| `scripts/nuance-marks.mjs` | The nuance check, copied from `ripe-audit`. `npm run nuance` runs it. |
| `docs/decisions.md` | The decision log. Each guide that says "the decision log of the project" means this file. |

## The boot and the router

- **`src/main.tsx`** makes the router, then the store, then dispatches `appStarted` one time, then renders. The store gets the router and hands it to each listener as `extra.router`.
- **`src/router/router.ts`** is a function, called one time from `main.tsx`. A router that a module makes at import time closes an import cycle: store → listener → router → routes → screens → store.
- **The browser router is the default.** For a host that cannot return `index.html` for each path, use `createHashRouter` in `router.ts` and in `types.ts`. No other file changes.
- **`src/hooks/useLocationBridge.ts`** is the one place that gives the location to the store, with `setLocation`. **`src/components/App/App.tsx`** calls it one time, and shows the child route through `<Outlet>`. The rules: `building-ripe-routing` → [setup.md](../building-ripe-routing/setup.md).

## The store

- **`src/store/types.ts`** has `Listener`, the form of each entry of a `<feature>.listener.ts`. It is a union of two forms: `actionCreator` or `matcher`. An entry with no trigger, or with two, is a type error. An entry for more than one action uses `matcher: isAnyOf(a, b)`. The effect gets `UnknownAction`, so an effect that reads a payload first narrows with `.match` of the action creator, and does not cast.
- **`ListenerExtra`** carries the router to each listener. The router is a live object, so it is not in the state: `state.router` holds only the last location.
- **`src/store/listener.ts`** has `makeListenerMiddleware(extra, entries)`: a new listener middleware with each entry on it, and with `onError: reportUncaught`. It narrows the union of each entry and gives each form to its overload of RTK with no cast. The test harness calls the same function, so a test registers a listener as the app does, and a throw that no listener holds is reported in a test too.
- **`src/store/failure.ts`** has the form of a failure: `Failure`, `FailurePayload`, `FAILURE_KINDS`, `thrownFailure(where, error)` and `isFailureAction`. A listener puts a failure in the payload of each failure action. A failure is data with no class, so the state and the actions stay serializable.
- **`src/store/store.ts`** has the reducer map and `makeStore(router)`. No module holds a store: a store that a module makes exists at import time, also in a test. `makeStore` takes no first state: a saved state comes back through an action.
- **`src/store/app/`** has two actions. `main.tsx` dispatches `appStarted` one time: a listener that works for the whole run of the app, such as a clock, starts on it. The app listener dispatches `appLoaded` one time, on the first `setLocation`: the first screen is then on the display.
- **`src/store/router/`** holds the last location that `setLocation` gave.
- **`src/config.ts`** is the one file that reads `import.meta.env`. A parameter of a feature is not here: it is a field of the initial state of its branch.

## The locale and the styles

- **`src/assets/locales/index.ts`** gives `text` and `fill`. A component imports its words from here and has no literal text.
- **`src/assets/styles/tokens.css`** has the order of the layers first, then each token on `:root`: the primitives of the design, then the roles that the components read.
- **`src/assets/styles/localProperties.ts`** is the type of an inline style that gives one value to a styled file as a `--_name` property.
- **`src/components/GlobalStyle/`** is the one place of global CSS. It imports `tokens.css` first.
- **`src/assets/styles/__tests__/tokens.test.ts`** tests the rules of the tokens on each `npm test`.

## Monitoring

The app reports from its first commit, with no vendor package. The terms are in the `GLOSSARY.md` of this package.

- **`src/lib/modules/monitoring/`** is the error-reporting seam: `reportError`, `reportFailure`, `reportUnexpected` and `setMonitoringContext`. The Console driver prints a report in development and sends it nowhere. A driver that throws stops in the seam: a report does not change what the user sees.
- **`src/shared/api/monitoring.ts`** is the one file that the monitoring branch and `listener.ts` import the four calls from. A feature does not report: its listener dispatches a failure action.
- **`src/store/monitoring/monitoring.listener.ts`** sets the monitoring context: each later report says where the user was.

| Tag | Set by | When |
|---|---|---|
| `route` | `monitoring.listener.ts`, on `setLocation` | from the first commit |
| `flow`, `step` | `monitoring.flows.listener.ts`, shipped with the flow engine | when the app adds the flow engine |
| `release` | the vendor driver, which gives the release of the build to its SDK | each report of a vendor driver; the Console driver has none |

### Reports of handled failures

The operator turns them on. `ripe-init` asks; an app that exists adds them when the operator asks. Each failure action is dispatched either way, so to turn them on changes no feature.

1. Copy `files-handled-failures/` of this skill to `src/`, with the same relative paths.
2. In `src/store/listener.ts`, import `listener as monitoringFailuresListener` from `./monitoring/monitoring.failures.listener`, and add it to the array after `monitoringListener`.
3. In `src/store/monitoring/expected.ts`, list each reason that the app plans for, under its call site. A reason under `'*'` is expected at each call site.

- **`monitoring.failures.listener.ts`** matches each failure action by its payload. It does not report an expected outcome. It reports an unexpected state at the warning level, and each other failure grouped by its call site and its reason.
- **`expected.ts`** is the data of the app. To stop the report of a failure that is noise, add its reason here. Do not change the listener.
