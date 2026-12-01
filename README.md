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
| **`building-ripe-store`** | Store branches: actions, reducers, listeners (8 patterns), API functions, dual-structure state, service-module boundary, optimistic updates, failures as dispatched failure actions that one monitoring listener reports |
| **`building-ripe-components`** | Component anatomy, semantic TSX, two-level aliases, class-based styled-components, composition, no-`useState` rule, HELPERS in the component |
| **`building-ripe-routing`** | Routes as feature affordances, React Router + `setLocation` bridge, preemptive hydration via listeners, idempotency in route listeners (entry + exit) |
| **`building-ripe-flows`** | Sequential user journeys on the flow engine: steps, the brain listener that decides transitions, gates, sub-flows, step URLs, renovating a config-driven wizard |
| **`building-ripe-tests`** | Reducer tests, listener tests via `makeTestHarness` (including the failure action a listener dispatches and what the monitoring listener reports), behaviour-level component tests with RTL. Five cardinal rules; explicit scope refusals (no snapshots, no e2e, no coverage thresholds). |
| **`ripe-audit`** | Sweep a Ripe codebase for maintenance quality. Produces an interactive HTML report at `<project>/docs/audits/` with H/M/L-graded findings the reviewer can comment on. Flags a failure that never reaches the monitoring listener (`STORE-M-FAILURE-LOST`). |
| **`ripe-overview`** | Reads the project and writes about it. A magazine-column-style HTML at `<project>/docs/overview/` with current state, history, simplicity radar (state / logic / TSX / routing / docs), and leverage picks. Auto dark/light mode by local hour. |
| **`ripe-next-*`** (7) | The Ripe Method on Next.js 16.4+ App Router: `ripe-next-init`, `-components`, `-routing`, `-data` (Server Components, Server Actions, Cache Components), `-client-state`, `-flows`, `-tests` |

Skills follow [Anthropic's best practices](https://docs.anthropic.com/en/docs/agents-and-tools/agent-skills/best-practices) — all SKILL.md files under 500 lines. Reference material uses progressive disclosure (loaded only when needed):

<details>
<summary><strong>Full skill architecture</strong></summary>

```
building-ripe-components/
  SKILL.md                 238 lines  Component patterns
  patterns.md                         Before/after examples
  styled.md                           Naming conventions

building-ripe-store/
  SKILL.md                 148 lines  Navigator: cardinal rules + common-tasks matrix
  creating-a-branch.md                End-to-end walkthrough for new branches
  action-payloads.md                  Payload-as-interface rule, naming, pitfalls
  state-shape.md                      State shape design + filteredItems projections
  listeners.md                        Listener patterns + preemptive hydration
  api.md                              Thin fronts over lib/modules, honest results

building-ripe-routing/
  SKILL.md                 289 lines  Routing patterns

ripe-init/
  SKILL.md                  96 lines  Scaffolding checklist
  claude-md-template.md               CLAUDE.md scaffold
  config-templates.md                 Config file templates
  store-templates.md                  Store file templates
  app-templates.md                    App + routing templates
  monitoring-templates.md             Error-reporting seam, Console driver, failure-action shape, monitoring listener

ripe-audit/
  SKILL.md                            Mission + when to use + how to run
  grading.md                          H/M/L/OK/Skip rubric, auto-grade logic
  runner.md                           End-to-end execution sequence
  report-template.html                Interactive HTML report skeleton
  checklists/
    components.md                     Per-rule checks against building-ripe-components
    store.md                          Per-rule checks against building-ripe-store
    routing.md                        Per-rule checks against building-ripe-routing
    tests.md                          Test-quality drift (missing tests, snapshots, hand-rolled stores)
    clean-code.md                     File size, JSX depth, dead code
    organisation.md                   Folder structure, imports, naming, tests

building-ripe-tests/
  SKILL.md                            5 cardinal rules + the harness + scope refusals
  reducer-tests.md                    Pure state transitions
  listener-tests.md                   makeTestHarness, vi.resetModules, debounce, service modules, failure actions, the monitoring listener
  component-tests.md                  RTL + Provider + harness; dispatch assertions; fireEvent for <select>

ripe-overview/
  SKILL.md                            Mission, signals, simplicity rubric, output schema
  writing-style.md                    Voice rules (tenses, banned AI-isms, length budgets, examples)
  report-template.html                Beautiful 3-section narrative + simplicity radar; auto dark/light by hour
```

</details>

---

## Error Reporting

A failure the user can recover from still has to reach an engineer. Ripe apps report through a vendor-neutral **error-reporting seam**, `src/lib/modules/monitoring`, which `ripe-init` scaffolds in every new app. It has four calls, and only the monitoring listener and the listener middleware's `onError` make them:

| Call | When |
|---|---|
| `reportError(where, error, details?)` | A throw no listener caught: the listener middleware's `onError` reports it with its stack |
| `reportFailure(where, reason, details?)` | The monitoring listener saw a failure action that is not an expected outcome |
| `reportUnexpected(where, message, details?)` | The monitoring listener saw a failure action for a state the journey should make impossible (warning level, never pages anyone) |
| `setMonitoringContext(tags)` | Tags every later report with route, flow, step, carrier, release. The monitoring listener sets the route on every `setLocation` |

A new app starts with the **Console driver**: it prints reports during development and sends them nowhere. A vendor driver replaces one line, `src/lib/modules/monitoring/driver.ts`, and no call site changes. ripe-skills ships no vendor driver; that lives in a separate setup skill.

The reporting rules live in `building-ripe-store` → *Reporting failures*:

1. **Every failure is a dispatched failure action.** A listener that catches an exception, gets `{ ok: false, reason }` or meets an impossible state dispatches its failure action, carrying `{ failure: { kind, where, reason } }`. A failure the user never sees still dispatches one.
2. **Call sites never report.** Only the monitoring branch, `store/monitoring`, has an `api/monitoring.ts`.
3. **The monitoring listener decides.** It matches every failure action by its payload and reports it, unless it lists the reason at that call site as an **expected outcome** (cancelled, not eligible). Filtering, ignoring and sampling live there and nowhere else.
4. **Components never report.**

**What is on by default.** Every app gets the seam, the monitoring context and the `onError` report, so with a vendor driver, unhandled exceptions and JS errors reach the vendor. Reporting *handled* failures, the monitoring listener's failure entry, is the operator's call: `ripe-init` asks, and an existing app adds it when the engineer asks. Call sites dispatch failure actions either way.

`building-ripe-tests` adds the matching patterns (a listener's test asserts the failure action it dispatched; the monitoring listener's tests assert what is reported and what is expected), and `ripe-audit` adds **`STORE-M-FAILURE-LOST`**: a `catch` or `{ ok: false }` that dispatches no failure action, a failure action the monitoring listener does not match, or a call site that still reports.

The vocabulary (report, error, failure, failure action, unexpected state, expected outcome, call site, monitoring listener, monitoring driver) is defined in the repo's [`GLOSSARY.md`](GLOSSARY.md). The seam and the drivers are [ADR 0001](docs/adr/0001-error-reporting-seam-and-drivers.md); who calls the seam is [ADR 0002](docs/adr/0002-one-monitoring-listener-reports-handled-failures.md).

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
