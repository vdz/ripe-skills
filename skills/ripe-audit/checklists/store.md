# Store Checklist — against `building-ripe-store`

---

## STORE-H-REDUCER-DECISION — Reducer with a business-decision `if`

**Rule source:** building-ripe-store/SKILL.md cardinal rule #2 + listeners.md → "What CAN live in a reducer vs what CAN'T"
**Severity:** H
**Counts as a decision:** a guard that ignores an action because of a phase, a status or an attempt number (`if (state.x.phase !== 'confirming') return;`), including a stale-attempt guard; and a late-answer guard: the reducer skips a payload older than what it holds (`incoming.updatedAt < existing.updatedAt`) or one for a different entity than the open one (`action.payload.runId !== state.runId`). The heuristic's regex does not find these: read each reducer's early returns. The listener decides whether the action counts. **Does not count:** a null guard on the entity being written, a dedupe of an ID in a collection, a cascade-delete, assigning a `filteredItems` list the listener dispatched.
**Heuristics:**
```
rg -nU 'addCase\([^)]+,\s*\(state[^)]*\)\s*=>\s*\{[^}]*\bif\b' src/store
```
The search finds only an `if` on the case's first lines. Also read every case that receives a loaded list or a server answer: a case that keeps what state already holds over the incoming payload without an `if` (`existing[id] ?? incoming`, `Math.max(state.seq, payload.seq)`) is the same late-answer decision.
For each hit, READ the surrounding case. Apply the test:
- "Is this mechanical care-taking of the stored data?" → OK (dedupe push, cascade delete, defensive null check, assigning a list the listener computed)
- "Should this happen?" → H (a decision; it belongs in a listener, and the reducer only assigns)
**False positives:**
- Dedupe (`if (!items.includes(id)) items.push(id)`) — mechanical care-taking.
- Cascade-delete (`if (state.activeId === deleted) state.activeId = null`) — mechanical care-taking.
- Null guard (`if (existing) state.byId[id] = {...existing, ...patch}`) — mechanical care-taking.
- Clean-up that follows the item just stored (`if (approval.status !== 'pending') delete state.notes[id]`): the action is applied in full and the `if` only removes leftovers that belonged to the old value — mechanical care-taking.
- Assigning a `filteredItems` list or a grouping that a listener computed and dispatched. (A reducer that filters, searches, sorts or groups by itself, `state.filteredItems = applyFilter(…)`, is a finding: which items belong is the listener's decision.)
**Fix template:** Split into two named actions; the listener dispatches the appropriate one based on `getState()`. See listeners.md "What CAN live in a reducer".

---

## STORE-H-BARE-PRIMITIVE-PAYLOAD — `createAction<primitive>`

**Rule source:** building-ripe-store/action-payloads.md → "Payload-as-Interface Rule"
**Severity:** H
**Heuristics:**
```
rg -n 'createAction<\s*(string|number|boolean)\s*>' src/store
```
**False positives:** None.
**Fix template:** Define `<ActionName>Payload` interface in `types.ts` with a named field. Use it as the generic.

---

## STORE-H-API-IN-REDUCER — API call inside a reducer case

**Rule source:** building-ripe-store/SKILL.md cardinal rule #2 + listeners.md
**Severity:** H
**Heuristics:**
```
rg -nU 'addCase\([^)]+,\s*async\s*\(' src/store
rg -nU 'addCase[\s\S]{0,300}?(await|fetch\(|api\.\w+\()' src/store
```
**False positives:** None — API calls must live in listeners.
**Fix template:** Move the call to a listener; the reducer assigns the success payload.

---

## STORE-M-BOOLEAN-PAYLOAD — `setX({ x: boolean })`

**Rule source:** building-ripe-store/action-payloads.md → "Be descriptive, not toggling"
**Severity:** M
**Heuristics:**
```
rg -nU 'createAction<\w*Payload>\([^)]+\)' src/store
```
Then read the payload interface definition; flag if it has a single `boolean` field.
**False positives:** None. Boolean payloads should always split into two events.
**Fix template:** Split into two no-payload actions (e.g. `dragEntered` / `dragLeft`, `wentOnline` / `wentOffline`). Delete the `SetXPayload` interface.

---

## STORE-M-UNMEMOIZED-SELECTOR — Derived selector without `createSelector`

**Rule source:** building-ripe-store/SKILL.md cardinal rule #6 + selectors.md → "The Shape That Performs Best"
**Severity:** M
**Heuristics:**
```
rg -n 'export const select\w+\s*=\s*\([^)]*state[^)]*\)\s*=>' src/store | rg '(\.map|\.filter|\.slice|\.sort|\.reduce|\{[^}]+:)'
rg -nU 'useAppSelector\(\s*\([^)]*\)\s*=>\s*(\[|\(\{|[^;]*?(\.map\(|\.filter\(|\.slice\(|\.sort\(|\.reduce\())' src/components
rg -n 'shallowEqual' src
```
For each hit of the first search, check whether the selector is wrapped in `createSelector(...)` somewhere above. A hit of the second is an inline selector that returns a new array or object: the component re-renders on every action in the app. A `shallowEqual` passed to `useAppSelector` marks an object built in the selector. Separately: a selector, memoised or not, that filters, searches or sorts the list a view iterates is a finding under this check — that list is `filteredItems`, computed by a listener and stored (state-shape.md → Pre-computed Projections). Resolving keys to items (`filteredItems.map((id) => byId[id])`) is fine.
**False positives:**
- Selectors that return a primitive (number, string, boolean) — including `.filter(...).length`, `.map(...).join(',')`, `.some/.every/.includes`. They cause no re-render; an un-memoised walk is graded under `STORE-L-SELECTOR-COST`.
- Selectors that return an existing slice reference (`state.x.y` — no `.map`/`.filter`/etc.).
- Selectors that return `.find(...)` — returns an existing element reference or `undefined`.
- An inline `useAppSelector((s) => ...)` that reads a field or looks an item up by key, including one whose result is destructured (`const { name, status } = useAppSelector((s) => s.runs.byId[id])`): the object exists in state.
- An inline selector whose walk ends in a primitive (`.filter(...).length`): no re-render, graded under `STORE-L-SELECTOR-COST`.
**Fix template:** A named selector: wrap with `createSelector` from `@reduxjs/toolkit`, with one input per field it reads. An inline selector that builds an object: select the state object that holds the fields and destructure it, or use one `useAppSelector` per value when they come from different places. An inline selector that builds an array for a list: the parent reads the keys and each row reads its own item. See selectors.md → "The Shape That Performs Best" and the "do I need to memoise?" test.

---

## STORE-L-SELECTOR-COST — Selector does needless work

**Rule source:** building-ripe-store/selectors.md → "The Shape That Performs Best"
**Severity:** L
**Heuristics:**
```
rg -nU 'createSelector\(\s*\[[^\]]*\],\s*\(\w+\)\s*=>\s*\w+(\.\w+|\[\w+\])*,?\s*\)' src/store   # memoised plain read
rg -n 'export const select\w+\s*=\s*\([^)]*state[^)]*\)\s*=>' -A4 src/store | rg '(\.filter\(|\.reduce\(|\.find\(|\.some\(|\.every\(|\.includes\(|Object\.(keys|values|entries)\()'   # un-memoised walk
rg -n 'createSelector\(' src/components   # selector created outside a selectors file
```
Report all sites as one note with two counts: `createSelector` calls whose result function returns its input or reads a field of it, and plain selectors that walk a collection to return a primitive or an existing item.
**False positives:**
- A walk over a constant or a fixed short tuple declared in code (not a collection in state).
- A `createSelector` whose result function builds a new array, object or function.
- A stable reader (selectors.md → "the stable reader").
**Fix template:** A memoised plain read: delete the `createSelector` and read the field. An un-memoised walk: wrap in `createSelector` with one input per field. A `createSelector` in a component file: move it to `<branch>.selectors.ts` at module level.

---

## STORE-M-PATCH-STATE-MACHINE — `patch: Partial<XState>` on a tagged-union state

**Rule source:** Proposed rule — no skill file states it yet. The reasoning, stated here so this
check is self-contained: when a state shape is a tagged union discriminated by an enum'd `status`,
a `patch: Partial<XState>` payload lets a caller write any subset of any variant's fields. That
defeats the discriminator — you can land in `status: 'error'` while still carrying `data` from the
success variant. Each legal transition should be its own action, naming what happened.
**Severity:** M
**Heuristics:**
- Find action payload interfaces:
  ```
  rg -nA 3 'interface \w+Payload\s*\{' src/store
  ```
- Flag payloads whose ONLY field is `patch: Partial<...>` where `...` is a state shape that has an enum'd `status` field.
**False positives:**
- Entity PATCH payloads (`{ shorthand, patch: Partial<Pick<Demo, 'name' | 'description'>> }`) — these are fine; the patch is over independent entity fields, not a tagged union.
**Fix template:** Split into one action per phase transition. Payloads carry the new data, never the status (the action IS the status).

---

## STORE-M-FAT-DISPATCH — Action payload carries an entity object instead of an ID

**Rule source:** building-ripe-store/action-payloads.md → "Pass the Minimum"
**Severity:** M
**Heuristics:**
```
rg -n 'dispatch\(\w+\(\{[^}]+:\s*\w+\.byId\[' src/store
rg -n 'dispatch\(\w+\(\{\s*(demo|product|order|user):' src/store src/components
```
**False positives:**
- A listener that genuinely needs to ship a server-fresh entity payload (e.g. `fetchDemoSuccess({ demo })`) — that's `success` payload, not an identifier dispatch. Flag only dispatches that could pass an ID and let the receiver look up.
**Fix template:** Replace with `dispatch(action({ shorthand }))`. The receiving listener reads `getState().X.byId[shorthand]`.

---

## STORE-H-IO-OUTSIDE-API — Network or platform call outside `store/<branch>/api/`

**Rule source:** building-ripe-store/api.md → "The Rule" and "The Grep"
**Severity:** H
**Heuristics:**
```
rg -n 'fetch\(|getUserMedia|enumerateDevices|localStorage|sessionStorage|postMessage|navigator\.clipboard|window\.mce' src \
  --glob '!src/store/*/api/**' --glob '!src/shared/api/**' --glob '!src/lib/modules/**' --glob '!**/__tests__/**'
```
Then, for each `api/` function, confirm its callers are listeners (`rg -n "from '@/store/<branch>/api" src` — hits in `src/components` are findings unless the import is a *read* of an already-open hardware handle, e.g. `cameraStream(step)` in a DOM-attach atom).
**False positives:**
- `lib/modules/**` — the deep implementation an `api/` function fronts.
- `config.ts` reading `import.meta.env` — that is its job (see STORE-M-ENV-OUTSIDE-CONFIG).
**Fix template:** Move the call into `store/<branch>/api/<verb><Thing>.ts` (or `src/shared/api/` when more than one branch calls it), return an honest result union (`SendResult`), call it from the branch's listener. See api.md.

---

## STORE-M-CLIENT-TYPES-AS-STATE — A service client's types used outside `api/`

**Rule source:** building-ripe-store/SKILL.md cardinal rule #7; api.md → "The App's Own Types" (the branch's `types.ts` declares its own state types; only `api/` imports a client's types and formats the response into the branch's)
**Severity:** M — nothing breaks at runtime today; the next schema change breaks every reducer, selector, component and fixture instead of one formatter.
**Heuristics:**
```
# client packages imported outside api/ (adjust the package pattern to the app's clients)
rg -n "from ['\"][^'\"]*(api-client|-sdk|/generated|graphql)[^'\"]*['\"]" src \
  --glob '!src/store/*/api/**' --glob '!src/shared/api/**' --glob '!src/lib/modules/**'
# state types aliased from response shapes
rg -n "(Result|Response|Fragment|Query|Dto)\b" src/store --glob '**/types.ts'
# an api function that returns the client's value without formatting it (matches a variable named `response`; READ the rest)
rg -n 'return response(\.\w+)?( \?\? [^;]+)?;' src/store --glob '**/api/*.ts'
```
Then READ each hit. A `types.ts` that aliases, re-exports or `Pick`s a client type is a finding. So is a listener, selector, component or non-api test that imports one, and an api function that hands the client's object (or its array) back unformatted.
**False positives:**
- `lib/modules/**` holding the deep client that an `api/` file fronts.
- A client that is not a service boundary: a UI library's prop types, a platform typing like `MediaStreamConstraints`.
- A name that only matches the pattern: `export type SearchResult = TutorialSummary` aliases the app's own type, not a client's.
**Fix template:** Declare the type in the branch's `types.ts` in its own terms (a const object + derived union for any closed set), add a `toX(clientValue): X` formatter in the api file, and return its result. Retype the non-api test fixtures as the branch's types.

---

## STORE-M-ENV-OUTSIDE-CONFIG — `import.meta.env` / `process.env` read outside `config.ts`

**Rule source:** building-ripe-store/api.md → "`config.ts` — the one reader of `import.meta.env`"
**Severity:** M
**Heuristics:**
```
rg -n 'import\.meta\.env|process\.env' src --glob '!src/config.ts' --glob '!**/__tests__/**'
```
**False positives:** `vite.config.ts` and other build files outside `src/`.
**Fix template:** Export a bare const from `config.ts` (`export const isDevBuild: boolean = import.meta.env.DEV`) and import that.

---

## STORE-M-CASE-WRITES-PARAMS — A reducer case writes a branch's parameters

**Rule source:** building-ripe-store/state-shape.md → "Default State Requirements" ("Parameters are defaults too": a check's `params` and the journey's knobs are declared in `initialState`, overridden only through `makeStore`'s `preloadedState`, and no case writes them)
**Severity:** M — it breaks the declaration rule (the reducer stops being the one place a reader learns how a check behaves), not runtime behaviour
**Heuristics:**
```
rg -n '\.params\s*=|\bparams:' src/store --glob '*.reducer.ts'
rg -n 'sharedTimeoutMs\s*=|allowTestSkip\s*=|validityDays\s*=' src/store --glob '*.reducer.ts'
```
Then READ each hit: is it inside the `initialState` literal (or the helper that builds it), or inside an `addCase`/`addMatcher` body? Only the second is a finding. Also flag a `params` module beside the reducer (`*.params.ts`, `*.config.ts`) or a `resolve<X>Params()` function anywhere under `src/` — the parallel config layer the rule deletes.
**False positives:**
- `idleCheck(params: CheckParams | null)` — the `initialState` helper's signature, and the literals `initialState` hands it.
- `resetCheck(previous)` / `{ ...previous, status: "idle", … }` — a reset that spreads the previous record keeps `params` without naming it; a spread is not a write.
- `check.params?.kind` in a `switch` — a read.
**Fix template:** Move the value into the record's literal in `initialState` and delete the case. Where a case restarts a check, route it through the reducer's `resetCheck(previous)` the way `checkStarted` does — `{ ...resetCheck(previous), status: "running", attempt: previous.attempt, progress: startingProgress(previous) }` — so `params` is carried by the spread and never assigned. A test that needs a different value preloads `diagnosticsWith({ params: { touchscreen: { windowMs: 1_000 } } })`; a client that needs one merges a partial state before `makeStore` and clamps into `LIMITS` there.

---

## STORE-H-CAST — `as` type assertion in app code

**Rule source:** building-ripe-store/SKILL.md → "The `Listener` Union" (narrow with `.match`, never `action.payload as`); the repo root `.eslintrc.js` runs `@typescript-eslint/consistent-type-assertions` with `assertionStyle: "never"` and CI lints client apps with it
**Severity:** H
**Heuristics:**
```
rg -n '\bas\s+[A-Z][A-Za-z<>\[\]|,\s]*' src --type ts --glob '!**/__tests__/**' | rg -v 'as const|import .* as |export .* as '
rg -n 'as unknown as|as any' src
```
**False positives:** `as const`; import/export aliasing. `lib/modules/**` fronting a third-party SDK with wrong typings may carry a cast **with a comment naming the upstream typing bug** — grade L.
**Fix template:** Narrow with the action creator's `.match`, a `value is T` predicate, `instanceof` on a nominal class, or `satisfies`. In a test, a typed factory (see tests.md → TEST-M-CAST-DOUBLE).

---

## STORE-M-FAILURE-UNREPORTED — A listener swallows a failure

**Rule source:** building-ripe-store/SKILL.md → "Reporting failures" (report, then dispatch the failure action; the call site decides whether a reason is an expected outcome); GLOSSARY.md → "Error reporting"
**Severity:** M — the user sees the failure state, but no engineer hears about it
**Heuristics:**
```
rg -n '\bcatch\s*[({]|dispatch\(\w+(Failure|Failed)\(|\breport(Error|Failure|Unexpected)\(' src/store \
  --glob '!**/__tests__/**' --glob '!src/store/*/api/**' | rg -v '// expected:'
```
One search lists every failure site (a `catch`, a dispatch of a `*Failure` / `*Failed` action) beside every report call, in line order. A line carrying `// expected: <reason>` is the call site marking an expected outcome, so the search drops it. Read the rest in pairs:
- A `catch` is reported when a `reportError(` line sits inside its braces, usually the next line.
- A failure dispatch is reported when a `reportFailure(` (or `reportError(`) line sits just above it in the same block.
- Any other `catch` or failure dispatch is a finding. A `catch` and the failure dispatch inside it are one finding, cited at the `catch` line.

Confirm with `rg -n -B 3 -A 3` around a hit when the pairing isn't obvious from line numbers.
**False positives:**
- A `catch` that only rethrows, or only returns on `TaskAbortError` (the listener was cancelled, which is the listener API working as designed).
- A failure action dispatched by the flow engine or another branch's listener that already reported the same failure. Report once, at the call site that received the failure.
- A report reached through a helper in the same branch (`reportAndFail(...)`): read the helper; it counts if it calls a report function from `src/shared/api/monitoring.ts`.
**Fix template:** Report, then dispatch. Import the report calls from `@/shared/api/monitoring` (the one front over the seam; a per-branch `api/monitoring.ts` copy is itself a finding). In a `catch`, call `reportError('<branch>/<listener>', err)` before the failure dispatch. On an `{ ok: false, reason }` answer, call `reportFailure('<branch>/<listener>', result.reason)` before it. When this call site plans for that reason (the user cancelled, the device is ineligible, validation failed), it is an expected outcome: leave it unreported and end the dispatch line with `// expected: <reason>`. See [building-ripe-store → Reporting failures](../../building-ripe-store/SKILL.md#reporting-failures).

---

## STORE-M-REPORT-NO-DISPATCH — A listener reports a failure and dispatches nothing

**Rule source:** building-ripe-store/SKILL.md → "Reporting failures", rule 1 (every report is followed by a failure action)
**Severity:** M — state never learns of the failure; a status stays `loading` or a step stays `checking` forever
**Heuristics:**
```
rg -n -A 4 '\breport(Error|Failure|Unexpected)\(' src/store --glob '*.listener.ts'
```
For each report call, read on to the end of its block. It passes when a `dispatch(` of a failure action (or of an action that ends the wait) follows before the block returns. A report followed only by `return`, a comment or the closing brace is a finding.
**False positives:** a helper that reports and dispatches in one call (`reportAndFail(...)`): read the helper.
**Fix template:** Add a failure action for the operation, dispatch it after the report, and give it a reducer case that ends the wait and stores the error. There is no "report only" exception.

---

## STORE-M-SECOND-COPY — State holds a second copy of an item

**Rule source:** building-ripe-store/state-shape.md → "One source of truth, and the structures that assist it"
**Severity:** M — two writers for one fact; the copy goes stale when the source changes
**Heuristics:** no grep finds this. Read every branch's `types.ts` and every `setStepData` call beside the collections in `byId`:
- A state field or step-data field typed as an item (`run: Run`, `agent: Agent`) or as an array of items, in a branch that does not own that collection.
- Fields that repeat an item's fields beside its key (`runId` with `runStatus`, `spendUsd`, `steps`).
- `items` not updated in the same reducer case that adds or removes the item in `byId`, or a removed item's key left behind in another record.
- A grouping or index besides `items` that a reducer builds by itself (`state.itemsByAgent[agentId].push(id)` in the case that stores the item): which items belong to a record is the listener's decision, and the reducer assigns what the listener dispatched.
**False positives:**
- A draft the user is editing before it is saved (it is not yet an item anywhere).
- A value frozen on purpose and named so (`limitAtStart`), with the reason in a comment.
- A snapshot held by a listener in a local variable for a rollback; it is not state.
**Fix template:** Store the key. Read the item from the branch that owns it (through its selector when one exists). Update `items` in the reducer case that changes `byId`. Compute any other record of items (a grouping, a filtered list) in a listener and dispatch it; it holds keys.

---

## STORE-H-RESTORE-UNCHECKED — A rollback restores a snapshot without a check

**Rule source:** building-ripe-store/listeners.md → "Optimistic Updates with Rollback" and "Snapshot, or a state that says 'in between'"
**Severity:** H — an update that arrived during the wait (a feed event, a second edit) is overwritten with stale data
**Heuristics:**
```
rg -n 'getOriginalState\(\)|const (before|original|previous|snapshot)\b' src/store --glob '*.listener.ts'
```
For each hit, find where the snapshot is dispatched back (a `catch`, an `{ ok: false }` branch). It passes when the listener first checks that state still holds what this listener wrote (the entry it wrote is still there by reference, or the declared in-between status is still set) and skips the restore otherwise. A wait that is a declared state (`deciding`, `saving`) with no snapshot passes.
**False positives:** `getOriginalState()` used only to tell a new item from a repeat, with nothing restored.
**Fix template:** In the listener, before dispatching the failure: `const untouched = getState().x.byId[id] === written;` and restore only when `untouched`. Or declare the wait as a state and drop the snapshot.

---

## STORE-M-API-DUPLICATE — An api function or formatter written twice

**Rule source:** building-ripe-store/api.md → "One operation, one api function, one formatter. Never copied."
**Severity:** M
**Heuristics:**
```
rg -n "from '@/store/\w+/api/" src/store --glob '!**/__tests__/**'
ls src/store/*/api src/shared/api
```
- First search: an import of another branch's `api/` is a finding (the function belongs in `src/shared/api/`). A branch importing its own `api/` by alias is fine.
- Then read the api files side by side: two files that call the same service operation, or two functions that build the same request or format the same shape, are one finding citing both.
- A per-branch `api/monitoring.ts` is a finding: the one front is `src/shared/api/monitoring.ts`. So is a per-feature `api/journeyStorage.ts`: the one front is `src/shared/api/journeyStorage.ts`.
- A formatter exported from one api file and imported by another is a finding: the operations that share the shape belong in one file.
**False positives:** two operations that return the same shape and already share one file with one formatter (one branch: in its `api/`; several branches: `src/shared/api/<entity>.ts`, the subscription included).
**Fix template:** Keep one function and one formatter in one file. Move it to `src/shared/api/` when a second branch calls it; callers that need a different wrapper shape the result themselves.

---

## STORE-L-SELECTOR-NOT-REUSED — A direct read repeats what a named selector already returns

**Rule source:** building-ripe-store/selectors.md → "Any read may cross branches" (when a named selector already returns the value, use it)
**Severity:** L — one grouped note for the project, never one per site
**Heuristics:** list the named selectors that are plain slice reads (`selectRun`, `selectAgent`, `selectFlow`), then search components, selectors and listeners for the same read written out (`state.runs.byId[runId]`, `getState().agents.byId[id]`).
- Report one finding that lists the sites, with the selector each could call.
**False positives:**
- **No named selector returns the value.** A direct read is then correct, in a component, a selector or a listener, in its own branch or another feature's. Never ask for a selector to be created.
- A selector file reading its own branch.
- An input of a `createSelector` that reads a field (`(state) => state.tools.byId`): a stable field read is the right input.
**Fix template:** Call the existing selector. Do not add a new one.

---

## OK — Sections to verify and report compliant

- Every network/platform call lives in `store/<branch>/api/` or `src/shared/api/`, no api function or formatter is written twice, and each is called from a listener → "OK — api grep clean, N api modules, all callers listeners"
- Service-client types imported under `store/*/api/` only; every state type declared in its branch's `types.ts` → "OK — client types stop at api/, N formatters"
- Every listener `catch` and failure dispatch reports first or is marked `// expected: <reason>`, and every report is followed by a failure dispatch → "OK — N/N failure sites reported or marked expected, N/N reports dispatch"
- `import.meta.env` read in `config.ts` only → "OK — one env reader"
- No reducer case assigns `params` or a journey knob; no `resolve<X>Params()` anywhere → "OK — parameters declared in `initialState` only"
- No `as` assertions in `src` → "OK — 0 casts (as const excepted)"
- All `createAction` payloads have named-field interfaces → "OK — N/N data-bearing actions follow payload-as-interface"
- All reducers' `if` guards are mechanical care-taking (no decisions) → "OK — N reducer guards are all mechanical care-taking"
- Every selector that builds a new array, object or function is a module-level `createSelector`; no inline selector returns a new reference; no `createSelector` wraps a plain read; no selector filters or sorts a list a view iterates → "OK — N/N derived selectors memoised, 0 memoised plain reads, lists come from `filteredItems`"
- No `setX({ x: boolean })` payloads → "OK — no boolean-toggle action payloads"
- `byId` is the only place an item lives; `items` changes in the same reducer case as `byId`; every other record of items holds keys and is assigned from a listener's dispatch → "OK — one source of truth per collection, N assisting structures hold keys"
- Every rollback checks before restoring, or the wait is a declared state → "OK — N optimistic waits: n declared states, n checked snapshots"
- All listener cross-branch placements correct (lives where it produces data) → "OK — N cross-branch listeners verified"
