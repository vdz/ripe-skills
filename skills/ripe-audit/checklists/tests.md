# Tests Checklist — against `building-ripe-tests`

The form of the tests. `ORG-M-TEST-COLOCATION` in `organisation.md` checks the place of a test file. This file checks what a test does.

Each search runs from the root of the project. The shipped tests of `ripe-init`, `building-ripe-store` and `building-ripe-flows` give no hit.

---

## TEST-M-REDUCER-NO-TESTS — A reducer has no test

**Rule source:** building-ripe-tests/kinds-of-test.md → "A reducer test calls the reducer with a state and an action, and reads the state"
**Severity:** M
**Heuristics:** for each reducer file, a test file in the `__tests__/` folder next to it must import it.
```bash
for f in src/store/*/*.reducer.ts; do
  base=$(basename "$f" .ts); dir=$(dirname "$f")
  rg -q "from '\.\./$base'" "$dir/__tests__" 2>/dev/null || echo "NO TEST: $f"
done
```
**False positives:** the engine files that `building-ripe-flows` ships in `src/store/flows/`. Their tests are in that skill, not in the project.
**Fix template:** add `src/store/<feature>/__tests__/<feature>.reducer.test.ts`. Copy `building-ripe-store` → `examples/store/devices/__tests__/devices.reducer.test.ts`: one test of the initial state, and one test for each case.

---

## TEST-M-LISTENER-NO-TESTS — A listener file has no test

**Rule source:** building-ripe-tests/kinds-of-test.md → "A listener test dispatches an action into the harness, and reads the state, the actions and the mocks"
**Severity:** M
**Heuristics:** for each listener file, a test file in the `__tests__/` folder next to it must import it. The test file can have the name of the feature or of a part: `<feature>.listener.test.ts`, `<feature>.<part>.test.ts`.
```bash
for f in src/store/*/*.listener.ts; do
  base=$(basename "$f" .ts); dir=$(dirname "$f")
  rg -q "from '\.\./$base'" "$dir/__tests__" 2>/dev/null || echo "NO TEST: $f"
done
```
**False positives:** a listener file with `export const listener: Listener[] = []`. The engine files that `building-ripe-flows` ships in `src/store/flows/`.
**Fix template:** add `src/store/<feature>/__tests__/<feature>.listener.test.ts`. Copy `building-ripe-store` → `examples/store/devices/__tests__/devices.listener.test.ts`: the `vi.mock` lines, the `beforeEach`, the helper `start`, and one group for each entry.

---

## TEST-M-HAND-ROLLED-STORE — A test makes its own store

**Rule source:** building-ripe-tests/writing-a-test.md → "A test makes its store with the shipped `makeTestHarness`"
**Severity:** M
**Heuristics:**
```bash
rg -n "configureStore\(|combineReducers\(|reducer:\s*\{" src --glob '**/__tests__/**' | rg -v 'src/store/__tests__/makeTestHarness\.ts'
cmp src/store/__tests__/makeTestHarness.ts <path-to-ripe-skills>/skills/building-ripe-tests/files/store/__tests__/makeTestHarness.ts
```
**False positives:** none. A second harness, or a harness that is not the shipped file, is the finding.
**Fix template:** copy `building-ripe-tests` → `files/store/__tests__/makeTestHarness.ts` to `src/store/__tests__/makeTestHarness.ts` with no change. Replace the store of the test with `makeTestHarness(listener, { preloadedState })`.

---

## TEST-M-MOCK-INSIDE-APP — A test replaces a file of the app with a mock

**Rule source:** building-ripe-tests/writing-a-test.md → "A store test replaces with a mock only the `api/` files"
**Severity:** M
**Heuristics:** the first search finds a mock that is not an `api/` file or a service module. The second search finds a mock of a service module in a store test that is not an `api/` test. The third search finds a mock of the monitoring front outside the tests of the monitoring branch and of `listener.ts`.
```bash
rg -n "vi\.mock\('" src --glob '**/__tests__/**' | rg -v "/api/|'@/lib/modules/|'@/config'"
rg -l "vi\.mock\('@/lib/modules/" src/store --glob '**/__tests__/**' | rg -v '/api/__tests__/'
rg -l "vi\.mock\('@/shared/api/monitoring'" src --glob '**/__tests__/**' | rg -v '^src/store/monitoring/|^src/store/__tests__/listener\.test\.ts'
```
**False positives:** the mock of `@/config` in a test of a module that reads the environment, such as `ripe-init` → `files/lib/modules/monitoring/__tests__/monitoring.silent.test.ts`. A mock of a service module in a component test: [component-tests.md → the service module](../../building-ripe-tests/component-tests.md#a-component-test-replaces-the-service-module-that-the-component-attaches-to-the-page).
**Fix template:** remove the mock. Give the state with `preloadedState`, and let the real reducer, selector and listener run. Move a call to the world outside the app into an `api/` function, and mock that function.

---

## TEST-M-CAST-DOUBLE — A test double has a cast

**Rule source:** building-ripe-tests/writing-a-test.md → "A mock is a `vi.fn()` in the factory of `vi.mock`, and the test reads it with `vi.mocked`"
**Severity:** M
**Heuristics:**
```bash
rg -n 'as unknown as|as any\b|as never|\(globalThis\.window as|\(window as' src --glob '**/__tests__/**'
rg -n 'delete \(' src --glob '**/__tests__/**'
```
**False positives:** `as const`. An import alias (`import { listener as brain }`).
**Fix template:** mock the file with `vi.mock('<path>', () => ({ <name>: vi.fn() }))`, and give the answer with `vi.mocked(<name>).mockResolvedValue(...)`. Give a whole object of the type that the function returns. A browser object is a fake class with `vi.stubGlobal`: `building-ripe-store` → `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts`.

---

## TEST-L-SELECTOR-NO-TESTS — A `createSelector` has no test

**Rule source:** building-ripe-tests/kinds-of-test.md → "A selector test dispatches into a harness with no listeners, and reads the selector two times"
**Severity:** L
**Heuristics:** for each selectors file with `createSelector`, a test file in the `__tests__/` folder next to it must import it.
```bash
for f in $(rg -l 'createSelector' src/store/*/*.selectors.ts 2>/dev/null); do
  base=$(basename "$f" .ts); dir=$(dirname "$f")
  rg -q "from '\.\./$base'" "$dir/__tests__" 2>/dev/null || echo "NO TEST: $f"
done
```
**False positives:** the engine files that `building-ripe-flows` ships in `src/store/flows/`.
**Fix template:** add `src/store/<feature>/__tests__/<feature>.selectors.test.ts`. Copy `building-ripe-store` → `examples/store/devices/__tests__/devices.selectors.test.ts`: one test for the result, and one test that two calls give the same reference.

---

## TEST-L-TEST-UTILS-FILE — A test folder holds a helper file that is not shipped

**Rule source:** building-ripe-tests/writing-a-test.md → "Each test file is in a `__tests__/` folder next to the file that it tests"
**Severity:** L
**Heuristics:**
```bash
rg --files src | rg 'test-utils'
rg --files src --glob '**/__tests__/**' | rg -v '\.test\.tsx?$' | rg -v 'src/store/__tests__/(makeTestHarness|settle|flowsWith|journeyHarness)\.ts$'
```
**False positives:** none.
**Fix template:** move each helper into the one test file that uses it. A helper that more than one feature needs is a request to the owner for a shipped file.

---

## TEST-L-IMPLEMENTATION-LEAK — A test imports a name other than `listener` from a listener file

**Rule source:** building-ripe-tests/writing-a-test.md → "A test imports the `listener` array of a listener file, with a static `import`"
**Severity:** L
**Heuristics:**
```bash
rg -n "^import \{[^}]*\} from '[^']*\.listener'" src --glob '**/__tests__/**' | rg -v "import \{ listener( as \w+)? \} from"
```
**False positives:** `import type { ... }` from a listener file.
**Fix template:** move the helper to a pure function in `src/lib/utils/<feature>/`, and test it there. Or delete the test, and test the entry through the harness.

---

## TEST-L-MODULE-RELOAD — A test loads a module again

**Rule source:** building-ripe-tests/writing-a-test.md → "A test imports the `listener` array of a listener file, with a static `import`"
**Severity:** L
**Heuristics:**
```bash
rg -n 'vi\.resetModules|await import\(' src --glob '**/__tests__/**'
```
**False positives:** none.
**Fix template:** remove `vi.resetModules()`. Replace the dynamic import with `import { listener } from '../<feature>.listener';` at the top of the file. Move a module variable of the listener into the state.

---

## TEST-L-HOISTED-MOCK — A mock is made with `vi.hoisted`

**Rule source:** building-ripe-tests/writing-a-test.md → "A mock is a `vi.fn()` in the factory of `vi.mock`, and the test reads it with `vi.mocked`"
**Severity:** L
**Heuristics:**
```bash
rg -n 'vi\.hoisted' src
```
**False positives:** none.
**Fix template:** put `vi.fn()` in the factory of `vi.mock`. Import the real name, and read it with `vi.mocked(<name>)`.

---

## TEST-L-WAIT-FOR — A test waits with `waitFor`

**Rule source:** building-ripe-tests/writing-a-test.md → "A test sets each wait of the state to 0"
**Severity:** L
**Heuristics:**
```bash
rg -n 'vi\.waitFor|waitFor\(' src --glob '**/__tests__/**'
```
**False positives:** none.
**Fix template:** set the wait in the preloaded state to 0, and replace the wait with `await settle();` from `@/store/__tests__/settle`.

---

## TEST-L-FAKE-TIMERS — A test that is not the test of the clock has fake timers

**Rule source:** building-ripe-tests/kinds-of-test.md → "Only the test of the clock has fake timers"
**Severity:** L
**Heuristics:**
```bash
rg -l 'vi\.useFakeTimers' src --glob '**/__tests__/**' | rg -v '/clock/'
```
**False positives:** none.
**Fix template:** set the wait in the preloaded state to 0, and wait with `settle()`. For a deadline, dispatch the tick action with a time: `building-ripe-store` → `examples/store/ui/__tests__/ui.listener.test.ts`, the group "a deadline".

---

## TEST-L-ACTION-TYPE-STRING — An assert compares an action type with a string

**Rule source:** building-ripe-tests/writing-a-test.md → "A test asserts an action with exact equality or with `.match`"
**Severity:** L
**Heuristics:**
```bash
rg -n "type\s*===\s*'|\.type\)\.toBe\(|toHaveProperty\('type'" src --glob '**/__tests__/**'
```
**False positives:** none.
**Fix template:** compare the actions with the action creators: `expect(harness.dispatched).toEqual([<creator>(<payload>)])`, or filter with `<creator>.match`.

---

## TEST-L-FAILURE-ANY-ERROR — A failure assert does not name the error

Before 3.0.0 this card was `TEST-L-REPORT-ANY-ERROR`, which asserted the report call.

**Rule source:** building-ripe-tests/writing-a-test.md → "A failure assert names the exact error"
**Severity:** L
**Heuristics:**
```bash
rg -n "expect\.any\(Error\)|failure: expect\.any|failure: expect\.anything\(\)|expect\(reportError\)" src --glob '**/__tests__/**' --glob '!src/store/monitoring/**' --glob '!src/lib/modules/monitoring/**'
```
**False positives:** none.
**Fix template:** make the error in the test, give it to the mock, and assert `expect(harness.dispatched).toContainEqual(<verb><Thing>Failure({ failure: thrownFailure('<feature>/<function>', error) }))`.

---

## TEST-L-JSDOM-OUTSIDE-TSX — The jsdom line is in a `.ts` test, or not in a `.tsx` test

**Rule source:** building-ripe-tests/component-tests.md → "Only a `.tsx` test file has the jsdom line"
**Severity:** L
**Heuristics:**
```bash
rg -l '@vitest-environment jsdom' src --glob '*.test.ts'
rg --files-without-match '@vitest-environment jsdom' src --glob '*.test.tsx'
```
**False positives:** none.
**Fix template:** remove the line from the `.ts` test. Put `// @vitest-environment jsdom` on the first line of the `.tsx` test.

---

## TEST-L-USER-EVENT — A component test uses `user-event`

**Rule source:** building-ripe-tests/component-tests.md → "A component test finds an element with `getByTestId`, and taps with `fireEvent`"
**Severity:** L
**Heuristics:**
```bash
rg -n '@testing-library/user-event|userEvent\.' src
```
**False positives:** none.
**Fix template:** replace each `userEvent` call with `fireEvent.click(screen.getByTestId('<component>-<part>'))`. Give the element a `data-testid` if it has none.

---

## OK sections to verify and report compliant

- Each reducer, listener file and `createSelector` file has a test → "OK — N/N files covered"
- `src/store/__tests__/makeTestHarness.ts` is the shipped file, and no test makes its own store → "OK — one harness"
- Each mock is an `api/` file or a service module in its allowed place, and only the monitoring tests mock the monitoring front → "OK — mocks only at the edge"
- No cast in a test double, no `vi.hoisted`, no `vi.resetModules` → "OK — typed mocks, static imports"
- No `waitFor`, and fake timers only in the test of the clock → "OK — no wait for real time"
- No action type string in an assert, and each failure assert names its error → "OK — exact asserts"
- The jsdom line only in `.tsx` tests, and no `user-event` → "OK — component tests in the shipped form"
