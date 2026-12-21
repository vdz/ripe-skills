# Changelog

## 3.0.0 — 2026-12-21

The first release since 2.4.1 on npm. It also holds 2.5.0 and 2.5.1, which were merged on GitHub but never published.

### Do this to update

1. Copy out any change you made inside a Ripe skill folder in `~/.claude/skills/`. The installer now replaces each Ripe skill folder, so a local edit there is lost.
2. Run `npx ripe-skills@latest`.
3. Restart Claude Code.

Skills that are not Ripe skills stay as they are.

### What changes for an app you build

- **Each skill holds a why, a flat rule and shipped code.** A guide rule has four parts: **Why**, **Rule**, **Check** and **Code**. The code is real files that the skill ships (`files/`, `examples/`). Claude copies them and changes only the names the skill says to change. There is no fenced template code in the guides now. See [ADR 0003](docs/adr/0003-skills-hold-whys-flat-rules-and-shipped-code.md).
- **A failure is an action, and one monitoring listener reports it.** A `catch` in a listener dispatches its branch's failure action with `{ failure: thrownFailure(where, error) }`. No call site calls the monitoring seam. The monitoring listener decides what to report, with `expected.ts` for the outcomes the app plans for. Reports of handled failures are the operator's choice: `ripe-init` asks, and to turn them on later changes no feature. A throw that no listener catches goes to the listener middleware's `onError`, which reports it. A new app gets `src/store/failure.ts`. See [ADR 0002](docs/adr/0002-one-monitoring-listener-reports-handled-failures.md).
- **A component holds no value, runs no effect and keeps no computed value.** `useState`, `useRef`, `useReducer`, `useEffect`, `useLayoutEffect`, `useMemo` and `useCallback` are not in components. A value goes to the store and a selector reads it. A rare case, such as `useLayoutEffect` to read the size of an element, is a hook in `src/hooks/` with a `// NUANCED:` mark.
- **`ripe-init` copies real files.** A new app gets `files/` and `files-root/` as they are. The router goes to every listener as `api.extra.router`. `App` calls the `useLocationBridge` hook one time to put each location in the store.
- **The flow engine ships as files** in `building-ripe-flows` (`src/store/flows/`), with journeys that have an address, gates and tests.
- **Local persistence is an option** in `building-ripe-store`: a snapshot in local storage. `main.tsx` dispatches `stateRestore(readSnapshot())` after it makes the store, and the listener of each branch takes back its part.
- **Tests:** `building-ripe-tests` ships the test harness and one test for each kind of test.
- **New: `ripe-next-*` skills** for the Next.js App Router (client state, components, data, flows, init, routing, tests).

### Proven to work

The repo has a proof app (`proof/`, not in the npm package). It copies every shipped file into one app, then runs the type check, the lint, 614 tests in 81 files, the nuance check and a scaffold check. It also runs on React 18 with React Router 6, React 18 with Router 7, and React 19 with Router 6.

### Guides removed or renamed

| Old | New |
|---|---|
| `building-ripe-routing/hydration.md` | `building-ripe-routing/address-to-state.md` |
| `building-ripe-tests/listener-tests.md`, `reducer-tests.md` | `building-ripe-tests/kinds-of-test.md`, `writing-a-test.md` |
| `ripe-init/app-templates.md`, `config-templates.md`, `store-templates.md`, `claude-md-template.md` | `ripe-init/files.md` and the shipped files in `files/` and `files-root/` |

New guides: `building-ripe-flows/engine.md`, `building-ripe-flows/journey-address.md`, `building-ripe-store/local-persistence.md`.

### Audit (`ripe-audit`)

- 87 cards (62 in 2.4.1). New cards cover the new rules: for example `COMPONENT-M-JSX-COMPUTES`, `STORE-H-SHIPPED-EDITED`, `FLOWS-H-BRAIN-NO-GOTO`, `TEST-L-FAKE-TIMERS`.
- `STORE-M-FAILURE-LOST` replaces `STORE-M-FAILURE-UNREPORTED` and `STORE-M-REPORT-NO-DISPATCH`: a `catch` that dispatches no failure action, or a call site that reports itself.
- `TEST-L-FAILURE-ANY-ERROR` replaces `TEST-L-REPORT-ANY-ERROR`: a failure test asserts the failure action with the exact error.
- Removed: `FLOWS-H-RAW-COUPLING`, `FLOWS-M-INTERACTION-AS-INTENT` (now `FLOWS-M-ONE-TAP-ONE-ACTION`), `TEST-L-DESCRIBE-COUNT`, `TEST-L-NO-VI-RESETMODULES`, `TEST-L-SNAPSHOT-USED`.
- `scripts/nuance-marks.mjs` finds a hook or a nuanced pattern without a `// NUANCED:` mark.

### An app built with 2.x

Nothing in an app changes when you update the skills. When Claude next changes a listener, it follows the new rules, and a `ripe-audit` run shows the old forms (for example a `catch` that calls `reportError`) as findings.
