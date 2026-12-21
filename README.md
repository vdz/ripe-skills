<p align="center">
  <img src="ripe-architecture-docs/media/ripe-title.jpg" alt="The Ripe Method" width="600" />
</p>

<h3 align="center">The front-end architecture that makes you want to write more code.</h3>

<p align="center">
  <a href="https://www.npmjs.com/package/ripe-skills"><img src="https://img.shields.io/npm/v/ripe-skills?color=A8694B&label=npm" alt="npm version" /></a>
  <a href="https://github.com/vdz/ripe-skills/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

---

## The Problem

Every front-end codebase hits a wall. New features get harder. Onboarding takes longer. The 10th developer adds code the 1st developer can't recognize. AI agents produce code that *works* but doesn't *fit*.

**The Ripe Method fixes this.** It's a front-end architecture where functional complexity grows with your product, but technical complexity stays flat.

```
Functional complexity:  ↗ growing with features — that's expected
Technical complexity:   → flat forever — that's the architecture
```

<p align="center">
  <img src="ripe-architecture-docs/media/ripe-simple-is-key.jpeg" alt="Simple is key" width="400" />
</p>

---

## What is The Ripe Method?

A complete front-end architecture for **React + Redux Toolkit** that enforces strict separation of concerns across three layers:

<p align="center">
  <img src="ripe-architecture-docs/media/ripe-three-layers.jpeg" alt="Three layers: Store, Business Logic, View" width="500" />
</p>

| Layer | What it does | What it never does |
|-------|-------------|-------------------|
| **Store** | Holds state, defines actions, simple reducers | Logic, API calls, decisions |
| **Business Logic** | Listeners orchestrate: API calls, decisions, side effects | Rendering, direct state mutation |
| **View** | Renders UI, dispatches actions | Logic, API calls, state management |

The rule: **push complexity inward.** The View is dumb. The Reducers are dumb. All the thinking happens in Listeners.

<p align="center">
  <img src="ripe-architecture-docs/media/ripe-info-cycle.jpeg" alt="Application Information Cycle" width="550" />
</p>

---

## Why Ripe?

### Battle-tested at scale

Born inside a B2C company that grew from 90 to 900+ developers. Dozens of client-facing applications — retail management, logistics, self-help portals, mobile — all built on the same architecture. The method survived 10x team scaling while keeping code complexity a plateau.

### Built for the agentic age

In 2026, we don't just write code — we orchestrate AI agents that write code. The Ripe Method is structured so that an LLM with a context window can navigate, understand, and generate code that fits. Every component, every store branch, every listener follows the same patterns. No tribal knowledge. No "you had to be there."

### Maintenance is 95% of the game

<p align="center">
  <img src="ripe-architecture-docs/media/ripe-maintenance.jpeg" alt="Maintenance is 95% of software's lifecycle" width="450" />
</p>

Every architectural decision is evaluated through one lens: *will this make maintenance easier or harder?* Ripe optimizes for the 95% of a product's life spent maintaining, extending, and evolving — not the 5% spent in greenfield excitement.

### The 16 Elements

<p align="center">
  <img src="ripe-architecture-docs/media/ripe-elements.jpeg" alt="The 16 Elements of the Ripe Architecture" width="500" />
</p>

<details>
<summary><strong>Expand to see all 16 elements</strong></summary>

| Category | Element | What it means |
|----------|---------|---------------|
| **State** | Application Scope | Every feature belongs to a defined scope with clear boundaries |
| | Immutable State | Never mutate state directly — create new versions |
| | Global State Only | One source of truth: the global store |
| **Code Style** | Declarative Code | Describe *what* you want, not *how* to get it |
| | Written For Humans | Optimize for readability — clear names, short functions |
| | Short Files | ~100 lines per file. Longer? Split it |
| **Structure** | Uniform Structures | Similar things look similar — same shape everywhere |
| | Fixed File Structure | Same folder layout, every project. Navigate blindfolded |
| | Loose Coupling | Modules depend on abstractions, not implementations |
| **Data Flow** | Unidirectional Flow | Action → Reducer → State → View. Never backwards |
| | Reactive View | The view reacts to state. It doesn't fetch or decide |
| | Event Driven | User interactions trigger actions that describe what happened |
| **Logic** | Isolated Business Logic | All logic lives in listeners. Not scattered across components |
| | Composition Over Configuration | Build complex features by combining simple pieces in JSX |
| | Quick Start Ready | Clone, install, run. No tribal knowledge required |
| **Vocabulary** | Application Vocabulary | Actions are the feature spec — reading them tells you what the app does |

</details>

---

## Quick Start

```sh
npx ripe-skills
```

That's it. All skills are installed into `~/.claude/skills/`. Claude Code knows how to build Ripe apps.

### Your first Ripe app

```sh
# Start a new project
claude
> /ripe-init

# Add a feature
> "Create a products store branch with fetch, success, and failure actions"
> "Create a ProductCard component that reads from the products store"
> "Add a /products route with preemptive hydration"
```

Claude follows the Ripe skills automatically — correct file structure, correct patterns, correct separation of concerns.

### Commands

```sh
npx ripe-skills                    # Install all skills
npx ripe-skills add <skill-name>   # Install a single skill
npx ripe-skills list               # Show available skills + install status
```

---

## The Skills

Fifteen skills that teach Claude Code the complete Ripe architecture, test it, audit it, and explain it. Eight cover the Vite + Redux Toolkit app; the seven `ripe-next-*` skills cover the same method on the Next.js App Router:

| Skill | What Claude Learns |
|---|---|
| **`ripe-init`** | Scaffold a new project: Vite, TypeScript, Redux store, routing, CLAUDE.md, and the error-reporting seam with the Console driver |
| **`building-ripe-store`** | Store branches: actions, reducers, listeners (8 patterns), API functions, dual-structure state, service-module boundary, optimistic updates, reporting failures (report, then dispatch) |
| **`building-ripe-components`** | A component shows the state and sends an action: SETUP and RETURN, an id as the prop, no `useState`/`useRef`/`useEffect`, JSX that computes nothing, `data-*` attributes and tokens in the style. Ships the `Button` and `Message` primitives, the one DOM-attach hook, and the `devices` pages as examples with tests |
| **`building-ripe-routing`** | Routes as feature affordances, React Router + `setLocation` bridge, preemptive hydration via listeners, idempotency in route listeners (entry + exit) |
| **`building-ripe-flows`** | Sequential user journeys on the flow engine: steps, the brain listener that decides transitions, gates, sub-flows, step URLs, renovating a config-driven wizard |
| **`building-ripe-tests`** | One rule and one shipped test for each kind of test: reducer, listener via `makeTestHarness` (including a report), selector, a request in flight, a live feed, the clock, a plain component (stops at the dispatch) and a journey (one walk with the real listeners). `fireEvent` and `getByTestId`; mocks only `api/` files and monitoring |
| **`ripe-audit`** | Sweep a Ripe codebase for maintenance quality. Produces an interactive HTML report at `<project>/docs/audits/` with H/M/L-graded findings the reviewer can comment on. Flags a listener that swallows a failure (`STORE-M-FAILURE-LOST`). |
| **`ripe-overview`** | Reads the project and writes about it. A magazine-column-style HTML at `<project>/docs/overview/` with current state, history, a simplicity score, and leverage picks. Auto dark/light mode by local hour. |
| **`ripe-next-*`** (7) | The Ripe Method on Next.js 16.4+ App Router: `ripe-next-init`, `-components`, `-routing`, `-data` (Server Components, Server Actions, Cache Components), `-client-state`, `-flows`, `-tests` |

Skills follow [Anthropic's best practices](https://docs.anthropic.com/en/docs/agents-and-tools/agent-skills/best-practices); reference material uses progressive disclosure (loaded only when needed):

<details>
<summary><strong>Full skill architecture</strong></summary>

```
building-ripe-components/
  SKILL.md                            Navigator: the whys, the files, the examples
  patterns.md                         The rules of a component file
  styled.md                           The rules of a style file: names, tokens, data-* attributes
  files/                              Shipped: Button, Message, useStartOnActivation
  examples/components/                DevicesPage, DeviceRow, DevicePage, RenameDialog, each with its test

building-ripe-store/
  SKILL.md                            Navigator: cardinal rules + common-tasks matrix
  creating-a-branch.md                End-to-end walkthrough for new branches
  action-payloads.md                  Payload-as-interface rule, naming, pitfalls
  state-shape.md                      State shape design + filteredItems projections
  listeners.md                        Listener patterns + preemptive hydration
  api.md                              Thin fronts over lib/modules, honest results
  selectors.md                        Selectors reference
  testing.md                          Testing a new branch

building-ripe-routing/
  SKILL.md                            Routing patterns
  setup.md                            Routing setup reference
  hydration.md                        Route-driven hydration and cleanup reference
  navigation.md                       Navigation reference

building-ripe-flows/
  SKILL.md                            Navigator for the flow engine
  creating-a-flow.md                  End-to-end walkthrough
  flow-state-model.md                 Intake, conclusions, the simplicity gate
  the-brain-listener.md               The feature listener that decides transitions
  flow-components.md                  Host, steps, and the mount-once contract
  gates-and-preflight.md              Preconditions as flow steps
  flow-tests.md                       Behavioural store tests for a journey
  renovating-a-flow.md                Renovating a legacy config-driven flow

building-ripe-tests/
  SKILL.md                            Navigator: the whys, the harness, one shipped test for each kind
  writing-a-test.md                   The form of a test file: the harness, the mocks, settle
  kinds-of-test.md                    One rule for each kind of store test
  component-tests.md                  The plain component test and the journey test
  files/store/__tests__/              Shipped: makeTestHarness.ts

ripe-init/
  SKILL.md                            The copy steps and the list of files
  files.md                            Why each file is as it is, and which files a builder changes
  files/                              Shipped: the files of `src/` (boot, router, store, app branch, monitoring seam, locale, tokens)
  files-root/                         Shipped: the files of the project root (configs, CLAUDE.md, docs/decisions.md)

ripe-audit/
  SKILL.md                            Mission + when to use + how to run
  grading.md                          H/M/L/OK/Skip rubric, auto-grade logic
  runner.md                           End-to-end execution sequence
  report-template.html                Interactive HTML report skeleton
  checklists/
    components.md                     Per-rule checks against building-ripe-components
    store.md                          Per-rule checks against building-ripe-store
    routing.md                        Per-rule checks against building-ripe-routing
    flows.md                          Per-rule checks against building-ripe-flows
    tests.md                          Test-quality drift (missing tests, snapshots, hand-rolled stores)
    clean-code.md                     File size, JSX depth, dead code
    organisation.md                   Folder structure, imports, naming, tests

ripe-overview/
  SKILL.md                            Mission, signals, simplicity rubric, output schema
  writing-style.md                    Voice rules (tenses, plain wording, examples)
  report-template.html                8-block report: timeline, ledger, heat map, leverage picks; auto dark/light by hour

ripe-next-init/
  SKILL.md                            Next.js App Router scaffold steps
ripe-next-components/
  SKILL.md                            Server/client component rules, CSS Modules
ripe-next-routing/
  SKILL.md                            App Router route rules
ripe-next-data/
  SKILL.md                            Server reads, Cache Components, Server Actions
ripe-next-client-state/
  SKILL.md                            Preference order for client state
ripe-next-flows/
  SKILL.md                            Flow engine hosted as a client island
ripe-next-tests/
  SKILL.md                            Test levels for a Next project
```

</details>

---

## Error Reporting

A failure the user can recover from still has to reach an engineer. Ripe apps report through a vendor-neutral **error-reporting seam**, `src/lib/modules/monitoring`, which `ripe-init` scaffolds in every new app. It has four calls, and only the monitoring branch and `src/store/listener.ts` call them:

| Call | When |
|---|---|
| `reportError(where, error, details?)` | A throw that no listener caught; `onError` of the listener middleware calls it, with the stack |
| `reportFailure(where, reason, details?)` | A failure action that is not an expected outcome |
| `reportUnexpected(where, message, details?)` | A failure action of the kind `unexpected`, at the warning level |
| `setMonitoringContext(tags)` | Tags every later report with route, flow, step, release. The scaffolded `store/monitoring` listener sets the route on every `setLocation` |

A new app starts with the **Console driver**: it prints reports during development and sends them nowhere. A vendor driver replaces one line, `src/lib/modules/monitoring/driver.ts`, and no call site changes. ripe-skills ships no vendor driver.

The rules live in `building-ripe-store` → `listeners.md`:

1. **A call site dispatches, it does not report.** Each `catch` dispatches the failure action of its request with `failure: thrownFailure('<feature>/<function>', error)`. An `{ ok: false, reason }` answer becomes a failure action with that reason. A failure action needs no reducer case.
2. **The monitoring branch decides.** `monitoring.failures.listener.ts` matches every failure action by its payload and reports it, except the reasons that `expected.ts` lists for that call site. It is the operator's choice: `ripe-init` asks, and turning it on later touches no feature.
3. **A throw no listener catches is still reported**, by `onError` of the listener middleware.
4. **Only through the shared api front.** `src/shared/api/monitoring.ts` is the one import of the four calls. Components and features never report.

`building-ripe-tests` adds the matching pattern (each failure test asserts the failure action with the exact error; no feature test mocks monitoring), and `ripe-audit` adds **`STORE-M-FAILURE-LOST`**: a `catch` that dispatches no failure action, or a call site that reports itself.

The vocabulary (report, error, failure, failure action, expected outcome, call site, monitoring listener) is defined in the repo's [`GLOSSARY.md`](GLOSSARY.md). The design decisions are [ADR 0001](docs/adr/0001-error-reporting-seam-and-drivers.md) (the seam and its drivers) and [ADR 0002](docs/adr/0002-one-monitoring-listener-reports-handled-failures.md) (one monitoring listener reports handled failures).

---

## Why This Tech Stack?

| Choice | Why |
|--------|-----|
| **React** | The dominant UI library. 3M+ weekly npm downloads. Massive ecosystem, talent pool, and tooling |
| **Redux Toolkit** | Predictable state management with a complete information cycle. Time-travel debugging. The most *predictable* tool — and predictability matters when half your team is AI agents |
| **Listener Middleware** | RTK's built-in replacement for thunks/sagas. Listeners react to any action, run async logic, and dispatch results. No extra dependencies |
| **styled-components** | Co-located styles with full CSS power. Class-based state styling. No Tailwind utility soup in your semantic JSX |
| **Vite** | Sub-second HMR. Native ESM. The build tool that doesn't make you wait |
| **TypeScript** | Strict mode. Types are documentation that the compiler enforces |
| **Vitest** | Vite-native testing. Fast, compatible with Jest APIs, zero config |

### Who uses React + Redux?

This isn't a niche stack. It's battle-tested at the largest scale:

- **Netflix** — Redux + redux-observable for concurrent async streams across their web UI
- **Uber** — Built Fusion.js, an entire framework with Redux as a first-class citizen. Hundreds of internal apps
- **Shopify** — Migrated their POS app from vanilla Redux to Redux Toolkit. Published a detailed case study
- **Airbnb** — Redux for committed/shared state, React state for ephemeral UI interactions
- **Twitter/X** — Normalized entity store with ID-based relationships across timelines
- **Dropbox** — Built the Rondo Framework on top of Redux to solve type-safe code splitting

---

## One More Thing

### Why "Ripe"?

Because the architecture is *ready*. Not green, not overcooked — ripe. Ready to be picked up and used. Ready to grow. Ready for whatever comes next.

The Ripe Method doesn't fight the future. It embraces it. When AI agents became the new team members in 2025, Ripe codebases were already structured for them — predictable, navigable, and simple enough that a fresh context window produces correct code on the first try.

That's not an accident. That's what happens when you optimize for maintenance from day one.

---

## Learn More

- **[The Ripe Method — Full Guide](ripe-architecture-docs/the-ripe-method.md)** — the complete architecture document with diagrams and examples
- **[the-ripe-architecture](https://github.com/vdz/the-ripe-architecture)** — the architecture repo

## License

MIT

---

<p align="center">
  <em>Created by <a href="https://github.com/vdz">Yehuda Gilead</a> | 2026</em>
</p>
