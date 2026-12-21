# Store Checklist — against `building-ripe-store`

**Rule sources** name a guide of `building-ripe-store` and the title of the rule in it.

**`$RIPE`** is the folder that holds the Ripe skills: the parent of the folder of this skill. Set it before the first search. Run each search from the root of the project.

**Shipped files are not searched for findings.** The files that `building-ripe-store` ships (`src/store/optimistic.ts`, `src/store/waits.ts`, `src/store/__tests__/settle.ts`) and the files that `building-ripe-flows` ships (`src/store/flows/`, `src/store/journey/`) hold constructs that the cards of this checklist find: a wait, `getOriginalState`, a condition in a reducer case. A hit in one of these files is not a finding. `STORE-H-SHIPPED-EDITED` and `FLOWS-H-ENGINE-EDITED` make sure that the files are equal to their source.

---

## STORE-H-SHIPPED-EDITED — A shipped file was changed

**Rule source:** building-ripe-store/SKILL.md → "How to use this skill"
**Why it matters:** a changed copy is not the code that the tests of the skill proved.
**Severity:** H
**Heuristics:**
```
diff -rq "$RIPE/building-ripe-store/files" src | grep '^Files'
diff -rq "$RIPE/building-ripe-store/files-local-persistence" src | grep '^Files'
```
Each line is a shipped file that differs from its source → H.
**False positives:** a shipped file that the project does not have (an app with no optimistic edit has no need for `optimistic.ts`; an app with local persistence off has no `src/store/snapshot/` and no `src/lib/modules/persistence/`).
**Fix template:** Copy the file again from `building-ripe-store/files/` or `building-ripe-store/files-local-persistence/`. Move the code of the feature to `src/store/<feature>/`.

---

## STORE-H-REDUCER-DECISION — A reducer case has business logic

**Rule source:** building-ripe-store/listeners.md → "A reducer case has no business logic"
**Severity:** H
**Business logic (a finding):** an `if`, a `?:`, a `??` or a `Math.max` in a case that reads what the data means — a status, a phase, a number, a time, a text; a case that keeps what the state holds over the payload (`existing[id] ?? incoming`); a case that filters, sorts, searches or groups by a value of the data. A listener does this work, and the case assigns the result to a declared field. **Storage logic (not a finding):** a condition that reads only ids and whether a record is there — the entity that the case writes to, a field of the payload that can be `null`, an id that is in a list already (no second add), the records of an entity that goes (each one deleted, the id removed from each list), a list that is longer than its declared maximum (the oldest ids removed, each with its record).
**Heuristics:**
```
rg -nU 'addCase\([^)]+,\s*\(state[^)]*\)\s*=>\s*\{[^}]*\bif\b' src/store
rg -n '\?\?|Math\.(max|min)|\.filter\(|\.sort\(|\.includes\(|\.push\(' src/store --glob '*.reducer.ts'
```
The first search finds only an `if` on the first lines of a case. READ each case of each reducer and apply the test:
- "Is the value there?" or "Is the id there?" → OK (`if (device) device.name = …`, `if (restore) state.byId[id] = restore`, `if (!state.items.includes(id)) state.items.push(id)`, `state.items = state.items.filter((item) => item !== id)`).
- "Is the list longer than its maximum?", where the maximum is a field of the state → OK (`const extra = state.eventItems.length - state.eventsMax; if (extra > 0) …`). The same test against a number that is written in the case → `STORE-M-CASE-WRITES-PARAMS`.
- A condition or a computation that reads a value of the data → H.
**False positives:**
- A `delete` of the records of one entity with no condition (`delete state.byId[id]; delete state.lastSeenById[id];`).
- An assignment of a list that the payload carries (`state.items = action.payload.items`, `state.filteredItems = action.payload.filteredItems`).
- A hit of the second search inside the `initialState` literal or a helper that builds it.
**Fix template:** Move the decision to a listener entry. A condition becomes two named actions, and the listener dispatches the one that applies after it reads the state. A computed list becomes a field of the payload: the listener makes `items` or `filteredItems`, and the case assigns it.

---

## STORE-H-BARE-PRIMITIVE-PAYLOAD — `createAction<primitive>`

**Rule source:** building-ripe-store/action-payloads.md → "A payload is a named interface, never a primitive"
**Severity:** H
**Heuristics:**
```
rg -n 'createAction<\s*(string|number|boolean)\s*>' src/store
```
**False positives:** None.
**Fix template:** Define `<ActionName>Payload` interface in `types.ts` with a named field. Use it as the generic.

---

## STORE-H-API-IN-REDUCER — API call inside a reducer case

**Rule source:** building-ripe-store/listeners.md → "A reducer case has no business logic"; api.md → "Each call to the world outside the app is a function in `api/`"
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

**Rule source:** building-ripe-store/action-payloads.md → "A payload has no boolean that chooses between two events"
**Severity:** M
**Heuristics:**
```
rg -nU 'createAction<\w*Payload>\([^)]+\)' src/store
```
Then read the payload interface definition; flag if it has a single `boolean` field.
**False positives:** None. Boolean payloads should always split into two events.
**Fix template:** Split into two no-payload actions (e.g. `dragEntered` / `dragLeft`, `dialogOpened` / `dialogClosed`). Delete the `SetXPayload` interface.

---

## STORE-M-UNMEMOIZED-SELECTOR — A selector makes a new array or object with no `createSelector`

**Rule source:** building-ripe-store/selectors.md → "A selector that makes a new array or object is a `createSelector`"; state-shape.md → "The list that a screen shows after a filter is a field"
**Severity:** M
**Heuristics:**
```
rg -n 'export const select\w+\s*=\s*\([^)]*state[^)]*\)\s*=>' src/store | rg '(\.map|\.filter|\.slice|\.sort|\.reduce|\{[^}]+:)'
rg -nU 'useAppSelector\(\s*\([^)]*\)\s*=>\s*(\[|\(\{|[^;]*?(\.map\(|\.filter\(|\.slice\(|\.sort\(|\.reduce\())' src/components
rg -n 'shallowEqual' src
```
For each hit of the first search, check whether the selector is a `createSelector`. A hit of the second search is an inline selector that returns a new array or object: the component renders again after each action of the app. A `shallowEqual` passed to `useAppSelector` marks an object that the selector makes. Separately: a selector, with or without `createSelector`, that filters, searches or sorts the list that a screen shows is a finding under this check. That list is `filteredItems`, which a listener computes and a reducer stores.
**False positives:**
- A selector whose result is a string, a number or a boolean, also when it walks a collection (`.filter(...).length`, `.some(...)`, `.join(',')`). A primitive is equal by value, so the selector is plain.
- A selector that returns a field of the state (`state.x.y`).
- A selector that returns `.find(...)`: an element that the state holds, or `undefined`.
- An inline `useAppSelector((state) => ...)` that reads a field or one item by its key.
**Fix template:** A named selector: make it a `createSelector` from `@reduxjs/toolkit`, with one input selector for each field that it reads, at module level in `<feature>.selectors.ts`. An inline selector that makes an object: select the state object that holds the fields, or use one `useAppSelector` for each value. An inline selector that makes an array for a list: the parent reads the ids and each row reads its own item. A filter, a sort or a search of the list of a screen: move it to a listener that dispatches `filteredItems`.

---

## STORE-L-SELECTOR-COST — A `createSelector` where a plain selector is correct

**Rule source:** building-ripe-store/selectors.md → "A selector that gives a field or a primitive is a plain function"
**Severity:** L
**Heuristics:**
```
rg -nU 'createSelector\(\s*\[[^\]]*\],\s*\(\w+\)\s*=>\s*\w+(\.\w+|\[\w+\])*,?\s*\)' src/store   # a createSelector that returns a field
rg -n 'createSelector\(' src/store -A4 | rg '(\.length|\.some\(|\.every\(|\.includes\(|\.join\(|`)'           # a createSelector that gives a primitive
rg -n 'createSelector\(' src/components                                                                # a createSelector outside a selectors file
```
Report all sites as one note. READ each hit of the second search: it is a finding only when the result of the selector is a string, a number or a boolean.
**False positives:**
- A `createSelector` whose result is a new array or object.
**Fix template:** A `createSelector` that returns a field or a primitive: make it a plain function. A `createSelector` in a component file: move it to `<feature>.selectors.ts`, at module level.

---

## STORE-M-PATCH-STATE-MACHINE — `patch: Partial<XState>` on a tagged-union state

**Rule source:** building-ripe-store/action-payloads.md → "A payload has no boolean that chooses between two events" (no payload is a part of the state type). The reasoning: when a state has a `status`, a `patch: Partial<XState>` payload lets a caller write the fields of one status together with a different status. Each change of the state is its own action, and its name says what occurred.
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

**Rule source:** building-ripe-store/action-payloads.md → "A payload from a component holds an id, not the thing"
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

## STORE-H-IO-OUTSIDE-API — Network or platform call outside `api/`

**Rule source:** building-ripe-store/api.md → "Each call to the world outside the app is a function in `api/`"
**Severity:** H
**Heuristics:**
```
rg -n 'fetch\(|getUserMedia|enumerateDevices|localStorage|sessionStorage|postMessage|navigator\.clipboard|new (EventSource|WebSocket)\(' src \
  --glob '!src/store/*/api/**' --glob '!src/shared/api/**' --glob '!src/lib/modules/**' --glob '!**/__tests__/**'
```
Then, for each `api/` function, confirm that its callers are listeners (`rg -n "from '@/store/<branch>/api" src`). A hit in `src/components` is a finding, with one exception: a component that attaches to an element a handle that a service module holds open (a camera stream for a `<video>`) reads it through an `api/` function.
**False positives:**
- `lib/modules/**` — the service module that an `api/` function calls, and the shipped persistence module that `src/main.tsx` calls.
- `config.ts` reading `import.meta.env` — that is its job (see STORE-M-ENV-OUTSIDE-CONFIG).
**Fix template:** Move the call into `store/<branch>/api/<function>.ts`, or into `src/shared/api/` when more than one branch calls it. The function throws when the call fails, and returns a result for an answer that the contract names. The listener of the branch calls it. See api.md.

---

## STORE-H-STORAGE-OUTSIDE-PERSISTENCE — The storage of the browser is used outside the persistence module

**Rule source:** building-ripe-store/local-persistence.md → "Only the persistence module uses the storage of the browser"
**Why it matters:** a value that a branch saves under its own key is a second copy of a fact that the snapshot holds, and it comes back on a different path.
**Severity:** H
**Heuristics:**
```
rg -n 'localStorage|sessionStorage|indexedDB' src --glob '!src/lib/modules/persistence/**' --glob '!**/__tests__/**'
```
Each hit → H. In an app with local persistence off, `src/lib/modules/persistence/` does not exist, so each use of the storage is a hit.
**False positives:** none.
**Fix template:** Remove the read and the write of the value. With local persistence on, the value is a field of the state, and its branch gets it back in its entry on `stateRestore`: see local-persistence.md → "A branch restores its own state".

---

## STORE-M-CLIENT-TYPES-AS-STATE — A service client's types used outside `api/`

**Rule source:** building-ripe-store/api.md → "The app has its own types; `api/` translates" (the `types.ts` of the branch declares its own state types; only `api/` knows the shape of the server and formats the answer into the types of the branch)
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

**Rule source:** building-ripe-store/api.md → "Only `config.ts` reads the environment"
**Severity:** M
**Heuristics:**
```
rg -n 'import\.meta\.env|process\.env' src --glob '!src/config.ts' --glob '!**/__tests__/**'
```
**False positives:** `vite.config.ts` and other build files outside `src/`.
**Fix template:** Export a bare const from `config.ts` (`export const isDevBuild: boolean = import.meta.env.DEV`) and import that.

---

## STORE-M-CASE-WRITES-PARAMS — A parameter is not a field of the initial state

**Rule source:** building-ripe-store/state-shape.md → "A parameter is a field of the initial state" (a wait, a limit or a period of a feature is declared in `initialState`, read from the state, written by no case, and changed for a test through `preloadedState`)
**Severity:** M — the app runs, but the reducer stops being the one place that says how the feature behaves
**Heuristics:**
```
rg -n '\b\w+(Ms|Limit|Max|Min|Days|Attempts)\s*=[^=]' src/store --glob '*.reducer.ts'
rg -n '\.params\s*=|\bparams:' src/store --glob '*.reducer.ts'
rg -n '\b\d{3,}\b|\b\d+_\d{3}\b' src/store --glob '*.listener.ts' --glob '*.selectors.ts'
ls src/store/*/*.params.ts src/store/*/*.config.ts 2>/dev/null; rg -n 'resolve\w+Params\(' src
```
READ each hit of the first two searches: inside the `initialState` literal it is correct; inside an `addCase` or `addMatcher` body it is a finding. A hit of the third search is a finding when the number is a wait, a limit or a period. A params module beside the reducer, or a `resolve<X>Params()` function, is a finding: a second place that holds parameters.
**False positives:**
- A reset that spreads the earlier record (`{ ...previous, status: 'idle' }`): a spread keeps the parameters and is not a write.
- A read of a parameter (`state.devices.searchWaitMs` in a listener or a selector).
- A number that is not a parameter: an HTTP status, an index.
**Fix template:** Declare the value as a field of `initialState`, with its unit in the name (`searchWaitMs`), and add a selector for it. The listener or the selector reads it from the state. Delete the case that writes it. A test that needs a different value gives it through `preloadedState`.

---

## STORE-H-CAST — `as` type assertion in app code

**Rule source:** building-ripe-store/listeners.md → "A listener file is one array of entries" (an effect narrows its action with `.match`); api.md → "The app has its own types; `api/` translates" (a type guard narrows an answer). The project lints with `@typescript-eslint/consistent-type-assertions`, `assertionStyle: "never"`.
**Severity:** H
**Heuristics:**
```
rg -n '\bas\s+[A-Z][A-Za-z<>\[\]|,\s]*' src --type ts --glob '!**/__tests__/**' | rg -v 'as const|import .* as |export .* as '
rg -n 'as unknown as|as any' src
```
**False positives:** `as const`; import/export aliasing. A cast with a `// NUANCED: <reason>` mark on the line before it — grade L, and list it for the owner.
**Fix template:** Narrow with the action creator's `.match`, a `value is T` predicate, `instanceof` on a nominal class, or `satisfies`. In a test, a typed factory (see tests.md → TEST-M-CAST-DOUBLE).

---

## STORE-M-FAILURE-UNREPORTED — A listener swallows a failure

**Rule source:** building-ripe-store/listeners.md → "Each `catch` reports first" and "An answer that the api function returns as a result is not an error"; GLOSSARY.md → "Error reporting"
**Severity:** M — the user sees the failure state, but no engineer hears about it
**Heuristics:**
```
rg -n '\bcatch\s*[({]|dispatch\(\w+(Failure|Failed)\(|\breportError\(|// expected:' src/store \
  --glob '!**/__tests__/**' --glob '!src/store/*/api/**'
```
One search lists each failure site (a `catch`, a dispatch of a `*Failure` / `*Failed` action) beside each report call and each `// expected:` line, in line order. Read them in pairs:
- A `catch` passes when its first line is a `reportError(` call.
- A failure dispatch passes when it is inside a `catch` that reported, or when the line before it is `// expected: <reason>`.
- Each other `catch` or failure dispatch is a finding. A `catch` and the failure dispatch inside it are one finding, cited at the `catch` line.

Confirm with `rg -n -B 3 -A 3` around a hit when the pairs are not clear from the line numbers.
**False positives:**
- A `catch` in a shipped helper (`src/store/waits.ts`, `src/store/optimistic.ts`, `src/store/journey/`) that handles the cancel of a listener.
- A failure action that the flow engine or the listener of a different branch dispatches after that listener reported the same failure. One failure has one report, at the call site that received it.
- A report through a helper of the same branch: read the helper; it passes if it calls `reportError` of `src/shared/api/monitoring.ts`.
**Fix template:** Import `reportError` from `@/shared/api/monitoring` (a copy in a branch, `api/monitoring.ts`, is itself a finding). In a `catch`, the first line is `reportError('<feature>/<function>', error)`. On an `{ ok: false, reason }` answer that the call site plans for (a name that is taken, an item that is gone), put `// expected: <reason>` on the line before the failure dispatch, and report nothing. A failed call that the feature does not plan for is a throw of the `api/` function, not a result. See [building-ripe-store → Each `catch` reports first](../../building-ripe-store/listeners.md#each-catch-reports-first).

---

## STORE-M-REPORT-NO-DISPATCH — A server request fails and no action says so

**Rule source:** building-ripe-store/listeners.md → "A request to a server ends in its success action or its failure action"
**Severity:** M — the state does not learn of the failure; a status stays `loading`, or an optimistic value stays on the screen
**Heuristics:**
```
rg -n -A 4 '\breportError\(' src/store --glob '*.listener.ts'
```
For each report call, read to the end of its block, and read the request action of the entry. It passes when a `dispatch(` of the failure action follows the report. A dispatch that a state check guards (`if (selectSearch(api.getState()) === text)`) passes: the answer is late, and the state moved on. A report with no dispatch after it is a finding when the call is a request to a server.
**False positives:**
- The error callback of a live feed (`onError`): it reports one message that is not an event, and the feed stays open.
- A helper that reports and dispatches in one call: read the helper.
**Fix template:** Add the failure action of the request, dispatch it after the report, and give it a reducer case that ends the wait. An optimistic edit sends `restore: kept.toRestore()` in the failure payload.

---

## STORE-M-FEED-NO-DECISION — A live feed has no entry in the decision log

**Rule source:** building-ripe-store/listeners.md → "The decision log says what the app does with a fast feed"
**Severity:** M — nobody chose what the app does when the feed is fast
**Heuristics:**
```
rg -n 'new (WebSocket|EventSource)\(|\bopenFeed\(' src --glob '!**/__tests__/**'
rg -n -i 'feed|events? (in|per|each) (one )?second|batch|each event' docs/decisions.md
```
The first search finds each live feed. The second search finds the entry of each feed in the decision log of the project, `docs/decisions.md`. Read each entry.
- A feed with no entry → M.
- An entry that does not give the largest number of events in one second, or does not say which of the two choices the listener makes → M.
**False positives:** a connection that sends one answer and closes.
**Fix template:** Add one entry to the decision log: the largest number of events in one second, the choice (each event is one action, or one action for each period) and the reason. Report the entry to the owner as an open question.

---

## STORE-M-SECOND-COPY — State holds a second copy of an item

**Rule source:** building-ripe-store/state-shape.md → "Each fact has one home; each other structure holds ids"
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

## STORE-H-RESTORE-UNCHECKED — A restore puts an old value back with no check

**Rule source:** building-ripe-store/listeners.md → "An optimistic edit keeps the old value with `keepBefore`"
**Severity:** H — an update that arrived during the wait (an event of a feed, a second edit) is replaced with old data
**Heuristics:**
```
rg -n 'getOriginalState\(\)' src/store --glob '!src/store/optimistic.ts' --glob '!src/store/journey/**' --glob '!**/__tests__/**'
rg -n 'const (before|original|previous|snapshot|old\w*)\b' src/store --glob '*.listener.ts'
```
A hit of the first search is a finding: only shipped code calls `getOriginalState`. For each hit of the second search, find where the kept value is dispatched back (a `catch`, an `{ ok: false }` branch). It is a finding when the listener does not first check that the state still holds the value that this action wrote.
**False positives:** a kept value that is only read (to compare, or to make the next list) and is not put back.
**Fix template:** `const kept = keepBefore(api, <a selector of the value>)` on the first line of the effect after the payload, before any `await`. The failure dispatch sends `restore: kept.toRestore()`, which is `null` when a later write changed the value. The reducer case puts `restore` back only when it is not `null`.

---

## STORE-M-API-DUPLICATE — An api function or formatter written twice

**Rule source:** building-ripe-store/api.md → "An api function that more than one branch calls is in `src/shared/api/`" and "The app has its own types; `api/` translates" (one operation has one function; one entity has one guard and one formatter)
**Severity:** M
**Heuristics:**
```
rg -n "from '@/store/\w+/api/" src/store --glob '!**/__tests__/**'
ls src/store/*/api src/shared/api
```
- First search: an import of another branch's `api/` is a finding (the function belongs in `src/shared/api/`). A branch importing its own `api/` by alias is fine.
- Then read the api files side by side: two files that call the same service operation, or two functions that build the same request or format the same shape, are one finding citing both.
- A per-branch `api/monitoring.ts` is a finding: the one front is `src/shared/api/monitoring.ts`.
- Two guards or two formatters for one entity are a finding. The correct form is one file in `api/` (`<thing>Entity.ts`) with the shape of the server, the guard and the formatter, which each `api/` function of the entity imports.
**False positives:** two operations that return the same shape and import one formatter.
**Fix template:** Keep one function for one operation, and one formatter for one entity. Move it to `src/shared/api/` when a second branch calls it; callers that need a different wrapper shape the result themselves.

---

## STORE-L-SELECTOR-NOT-REUSED — A direct read repeats what a named selector already returns

**Rule source:** building-ripe-store/selectors.md → "A named selector is `select<Thing>` in `<feature>.selectors.ts`"; listeners.md → "A listener reads any branch" (when a named selector for the value exists, each reader uses it)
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

- No shipped file of `building-ripe-store` changed → "OK — N shipped files are equal to their source"
- Each network or platform call is in `store/<branch>/api/` or `src/shared/api/`, no api function or formatter is written twice, and listeners call them → "OK — api search clean, N api functions, all callers listeners"
- The shape of the server is used under `api/` only; each state type is declared in the `types.ts` of its branch → "OK — server types stop at api/, N formatters"
- Each listener `catch` reports first; each failure dispatch outside a `catch` has `// expected: <reason>` or a report before it; each server request ends in its success action or its failure action → "OK — N/N failure sites reported or marked expected, N/N server requests end in an action"
- `import.meta.env` read in `config.ts` only → "OK — one env reader"
- Each wait, limit and period is a field of `initialState`; no case writes one; no listener holds one as a number → "OK — N parameters, all declared in `initialState`"
- No `as` assertions in `src` → "OK — 0 casts (as const excepted)"
- Each `createAction` payload is an interface with named fields → "OK — N/N actions with data have a payload interface"
- Each `if` in a reducer case reads only ids, whether a record is there, and whether a list is longer than its declared maximum; no case filters, sorts or searches by a value of the data → "OK — N reducer conditions, all tests of presence or of a maximum"
- Each live feed has an entry in the decision log → "OK — N live feeds, each with its rate and its choice in the decision log"
- Each selector that makes a new array or object is a `createSelector` at module level; no inline selector returns a new reference; no `createSelector` returns a field or a primitive; no selector filters or sorts the list of a screen → "OK — N `createSelector`, all make a new array or object; lists come from `filteredItems`"
- No `setX({ x: boolean })` payloads → "OK — no boolean payloads that choose between two events"
- `byId` is the only place an item lives; `items` changes in the same reducer case as `byId`; each other record of items holds ids and is assigned from the payload → "OK — one home for each collection, N other structures hold ids"
- Each optimistic edit keeps its old value with `keepBefore` → "OK — N optimistic edits, all with `keepBefore`"
- Each listener is in the branch whose state it changes → "OK — N listeners that read a second branch, all in the correct branch"
