# CLAUDE.md Template

Generate this file at the project root. Replace `PROJECT_NAME` and fill in project-specific values.

```markdown
# PROJECT_NAME — Claude Context

## What This Is
{One paragraph: what the app does, who uses it, what it replaces (if anything).}

## Progress & Documents
- **Plan:** {path/to/plan.md or "TBD"}
- **Progress:** PROGRESS.md (in this directory)
- **Archive:** TASK-ARCHIVE.md (in this directory)
- **Branch:** {branch-name}

## Workflow
- **Outer loop:** {this project's spec/interview → implement → review process, if any}
- **Task authority:** {PROGRESS.md or the issue tracker — name the one that's authoritative}
- **Inner loop:** `building-ripe-store` → The Feature Loop

## Architecture: Ripe Method
This project follows **The Ripe Method** — a strict separation of concerns:

- **Components** are passive and reactive — they read from the store and dispatch actions. No business logic, no API calls, no `useEffect` for data loading.
- **Reducers** do simple assignment and mechanical data maintenance — an `if` may guard a data invariant (e.g. does this member exist before delete/update); never business decisions, never API calls. A reducer never ignores an action because of a phase, a status, an attempt number or a late answer: the listener drops it. A filtered or sorted list a view iterates is `filteredItems`, computed by a listener and stored as keys.
- **Listeners** orchestrate everything and own all business decisions — they react to actions, call pure helpers, make API calls, and dispatch results.
- **Helpers** live in `lib/utils/` — genuinely pure, reusable functions called *from* listeners; no Redux, no decisions of their own. This keeps listeners thin and lets pure logic be unit-tested without a store. Deep implementations fronted by an `api/` function (a bridge, a codec) live in `lib/modules/`.
- **I/O** — every network or platform call is a function in `store/<branch>/api/`, or in `src/shared/api/` when more than one branch calls it, called only from a listener. Its formatter sits in the same file; neither is written twice. `config.ts` is the one reader of `import.meta.env`.

## TSX Return Statement Rules
1. Semantic names only — no implementation names
2. Two-level alias pattern
3. No ternaries or className assembly in JSX — variants are `data-*` attributes
4. Short inline dispatch lambdas ARE OK
5. Visual separators are CSS, not components
6. Tooltips use native title attribute
7. Every semantic element carries a `data-testid` — kebab-case, component-prefixed

## Import Conventions
```typescript
// Copy from the locale, never a literal in the JSX
import { fill, text } from "@/assets/locales";

// Local aliases — from component's own styled file
import { ComponentNameHeader, ComponentNameTitle, ComponentNameContent, ComponentNameActions } from "./ComponentName.styled";
```

## Key Files
```
src/
├── assets/
│   ├── locales/       # Typed copy: `text` and `fill` (index.ts), the English resource (en.ts)
│   └── styles/        # tokens.css (tokens + layer order), localProperties.ts, __tests__/tokens.test.ts
├── config.ts          # Bare consts; the only reader of import.meta.env
├── lib/
│   ├── utils/         # Pure helpers called from listeners (no Redux)
│   └── modules/       # Deep implementations fronted by an api/ function
│       └── monitoring/ # Error-reporting seam: reportError · reportFailure · reportUnexpected · setMonitoringContext
├── shared/
│   └── api/           # Api functions more than one branch calls; monitoring.ts is the report front
├── store/
│   ├── store.ts       # reducer map + makeStore(router, preloadedState?)
│   ├── listener.ts    # registerListener + initAppListeners
│   ├── types.ts       # Shared types (Listener union, LoadingState)
│   ├── __tests__/     # makeTestHarness — the one test seam
│   ├── app/           # App state branch
│   ├── monitoring/    # Listener only: sets route (flow, step) as monitoring context
│   └── router/        # React Router ↔ Redux bridge
├── components/        # Every React component; grouping folders allowed
│   ├── App/           # Root component with setLocation bridge
│   └── GlobalStyle/   # Reset + base layers; imports tokens.css first
├── router/
│   ├── router.ts      # createAppRouter() — made in main.tsx, handed to listeners
│   ├── routes.tsx     # Route tree
│   └── types.ts       # AppRouteObject
├── setupTests.ts      # Registers the jest-dom matchers for every test
└── main.tsx           # Entry point — createAppRouter(), makeStore(router) once, GlobalStyle
```

Added later, as the app grows: feature branches under `store/<branch>/` (with `api/`), the flow
engine under `store/flows/`, shared controls under `components/primitives/`, client and theme
overlays under `assets/styles/clients/` and `assets/styles/themes/`, more files in `src/shared/api/` when a second branch needs an api function, and a `ui` branch with the first
application-wide dialog (`ui.dialogs.<name>: { show }`) or when the theme becomes switchable.

## Skills to Follow
- `building-ripe-store` — slices, actions, reducers, listeners, API functions
- `building-ripe-components` — component anatomy, semantic TSX, two-level aliases
- `building-ripe-routing` — React Router + setLocation bridge
- `building-ripe-flows` — sequential journeys on the flow engine
- `building-ripe-tests` — reducer/listener/selector/component tests, the test harness
- `ripe-audit` — standards review before merge
- `ripe-overview` — project state report

## Ripe deviations
Intentional divergences from the Ripe skills. `ripe-audit` reads this section, marks a finding that matches an entry `(Skip)`, and reports code that has drifted from its entry.

{None yet. One bullet per deviation: the rule or audit ID, what this project does instead, where, and why. For example: `STORE-M-ENV-OUTSIDE-CONFIG` — `src/legacy/env.ts` reads `import.meta.env` because the legacy bridge needs it at import time.}

## Build & Dev
```bash
npm install
npm run dev           # dev server
npm test              # run tests
npm run typecheck     # type check
npm run lint          # from the repo root when the app lives in a monorepo — CI lints from there
```

## Backend Contracts
{List API endpoints, signing, logging format. These are fixed by the backend; change them only with the backend team. Remove this section if no backend yet.}

## Testing
- **Tests go in `__tests__/` subdirectories** — never alongside source
- **Harness:** `store/__tests__/makeTestHarness.ts`; test doubles are typed factories in `*.test-utils.ts`, never casts
- **Framework:** Vitest in the `node` environment; a test that needs a DOM starts with `// @vitest-environment jsdom`. Component tests use React Testing Library, `userEvent` and the jest-dom matchers `src/setupTests.ts` registers
```
