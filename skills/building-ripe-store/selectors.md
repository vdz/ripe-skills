# Selectors

## When to read this

- A component or a listener must read a value from the state.
- A value on the screen follows from more than one field.
- A selector gives a list or an object that it makes.

| File | What it shows |
|---|---|
| `examples/store/devices/devices.selectors.ts` | Plain selectors, a selector for one entity, a selector that reads the clock, one `createSelector`. |
| `examples/store/ui/ui.selectors.ts` | Plain selectors. One of them computes a string. |
| `examples/store/clock/clock.selectors.ts` | Two plain selectors. |

## Rules

### A named selector is `select<Thing>` in `<feature>.selectors.ts`

**Why:** one name for one read lets one search find each reader of a field, and a change of the shape of the state is then one edit.
**Rule:** a named selector is an exported function `select<Thing>(state: RootState)` in `src/store/<feature>/<feature>.selectors.ts`. If a named selector for a value exists, each reader uses it. If none exists, a reader reads the field directly. No rule asks for a selector for each field.
**Check:** `STORE-L-SELECTOR-NOT-REUSED`
**Code:** `examples/store/devices/devices.selectors.ts`.

### A selector for one entity takes the id and gives `null` when the entity is not there

**Why:** a read of `byId[id]` gives `undefined` for an id that left the collection, and the type does not say so.
**Rule:** the selector is `select<Thing>(state, id)`. It returns the entity, or `null`. Each reader handles the `null`.
**Check:** `examples/store/ui/__tests__/ui.listener.test.ts` — "a tap for a device that is not in the list opens nothing".
**Code:** `examples/store/devices/devices.selectors.ts` — `selectDevice`.

### A selector that gives a field or a primitive is a plain function

**Why:** `useAppSelector` compares each result with the last one by `===`. A field of the state, a string, a number and a boolean are equal while nothing changed, so the component does not render again. A `createSelector` adds nothing here.
**Rule:** a selector that returns a field of the state is a plain function. A selector that computes a string, a number or a boolean is a plain function also.
**Check:** `STORE-L-SELECTOR-COST`
**Code:** `examples/store/ui/ui.selectors.ts` — `selectThemeClassName`; `examples/store/devices/devices.selectors.ts` — `selectIsOnline`.

### A selector that makes a new array or object is a `createSelector`

**Why:** a new array is not `===` to the last one, so the component renders again after each action of the app.
**Rule:** a selector whose result is an array or an object that it makes is a `createSelector`, with one input selector for each field that it reads. It is at module level in the selectors file. An inline selector in a component never makes an array or an object. The list that a screen shows after a filter, a sort or a search is not a selector: [state-shape.md → The list that a screen shows after a filter is a field](state-shape.md#the-list-that-a-screen-shows-after-a-filter-is-a-field).
**Check:** `STORE-M-UNMEMOIZED-SELECTOR`; `examples/store/devices/__tests__/devices.selectors.test.ts` — "gives the same array again while the list is the same".
**Code:** `examples/store/devices/devices.selectors.ts` — `selectModels`.

### A selector reads any branch

**Why:** a branch that cannot read a second branch keeps a copy of its data, and the copy goes stale.
**Rule:** a selector reads the fields of each branch that it needs. A value that changes with time reads the time from the `clock` branch.
**Check:** `STORE-M-SECOND-COPY`; `examples/store/devices/__tests__/devices.selectors.test.ts` — the group "selectIsOnline".
**Code:** `examples/store/devices/devices.selectors.ts` — `selectIsOnline` reads `state.clock.now`.
