# Selectors Reference

## When to read this
- Writing or naming a selector for a branch
- Deciding between an inline `useAppSelector` arrow, a plain function selector, and `createSelector`
- Debugging "why does this component re-render on dispatches that touched an unrelated branch?"
- Wondering whether React 19 / the React Compiler makes `createSelector` unnecessary

## Contents
- The shape that performs best
- When you need a named selector (and when you don't)
- Plain function vs memoised — the mechanical choice
- The "do I need to memoise?" test
- React 19 / React Compiler
- Parametric selectors
- Inputs are the fields you read, not the branch — the stable reader

For the upstream question — whether a value belongs in state at all or should be derived — see [state-shape.md → What Belongs in State vs Selectors](state-shape.md#what-belongs-in-state-vs-selectors). For testing derived selectors, see the `building-ripe-tests` skill.

## The Shape That Performs Best

`useAppSelector` does not cache. After every dispatched action, in any branch, it runs the selector again and compares the result with the previous one by `===`. The component re-renders only when the two differ. So a selector has two costs:

- **Run cost.** The body runs once per action for every mounted component that uses it.
- **Re-render cost.** A result that is a new reference re-renders the component, even when nothing it shows changed.

Five rules keep both at the minimum:

1. **Return a value that already exists in state, or a primitive.** A field, an item looked up by key, a number, a string, a boolean. The reference stays the same until a reducer replaces it, so the comparison is exact and the body costs one property lookup. Inline or named makes no difference to performance here, and `createSelector` around such a read only adds a cache lookup.
2. **Never build an object or array inside the selector.** `(s) => ({ a: s.x.a, b: s.y.b })` is a new reference on every run, so the component re-renders on every action. Taking several fields from one object that exists in state is fine, and reads well: select the object and destructure it. The component then re-renders when that object changes, so select the smallest object that holds the fields (an item, a sub-object), not a whole branch that changes often. Values from different places take one call each; do not pass `shallowEqual` to make a built object work.
3. **A rendered list reads keys; each row reads its own item.** The parent selects the key list (`items` or `filteredItems`) and passes each key down. The row selects `byId[key]`. When one item changes, one row re-renders and the parent does not.
4. **A body that walks a collection or builds a new value is a `createSelector`.** That covers `.map / .filter / .reduce / .find / .some`, a loop, an object or array literal, a spread, and a returned function. Memoised, the body runs only when one of its inputs changed instead of on every action, and it returns the same reference until then. Declare it once at module level in `<branch>.selectors.ts`, never inside a component.
5. **Inputs are the fields the result depends on, not the branch.** See [the stable reader](#inputs-are-the-fields-you-read-not-the-branch--the-stable-reader) below.

```typescript
// ✅ Parent reads keys, row reads its item
const runIds = useAppSelector((s) => s.runs.filteredItems);
// … <RunRow key={id} runId={id} />

// in RunRow
const run = useAppSelector((s) => s.runs.byId[runId]);

// ✅ Several fields from one object that exists in state
const { name, status, startedAt } = useAppSelector((s) => s.runs.byId[runId]);

// ❌ An object built in the selector: re-renders on every dispatch in the app
const { status, agentName } = useAppSelector((s) => ({ status: s.runs.status, agentName: s.agents.byId[id].name }));

// ❌ Memoising a field read: same result as the plain read, plus a cache lookup
export const selectStatus = createSelector([(s: RootState) => s.runs.status], (status) => status);
```

Both libraries warn about these mistakes in a development build. React-Redux logs "returned a different result when called with the same parameters" for a selector that builds a new reference. Reselect logs "result function returned its own inputs without modification" for a `createSelector` that memoises a plain read. Fix the selector when either appears; do not silence the check.

## When You Need a Named Selector (and When You Don't)

You don't need a named selector for every read. Components can pass an inline function to `useAppSelector` for direct prop reads:

```typescript
// ✅ Inline — direct prop read; no need to name it
const status = useAppSelector((s) => s.demos.status);
const shorthand = useAppSelector((s) => s.current.shorthand);
```

Named selectors in `<branch>.selectors.ts` earn their place when they're:
- **Branch-level useful** — `selectAllDemos`, `selectHiddenCount`, `selectItems` — anything multiple components or listeners read.
- **Derived / computed** — anything that walks a collection (`.map / .filter / .slice / .reduce / .find / .some`) or builds a fresh object/array. These are always named, because they are always `createSelector` at module level.
- **Documented** — names like `selectIsLoaded` carry semantic meaning that's worth lifting out of the inline arrow.

If a read is used in exactly one place and is just a slice read, inline is fine. Don't pre-emptively name everything.

### Any read may cross branches

The store is one global state, and its main advantage is that anything can read anything from anywhere. A component, a selector or a listener reads whatever it needs from any branch:

```typescript
// ✅ A component of one feature reads another feature's branch
const tool = useAppSelector((s) => s.tools.byId[name]);

// ✅ One branch's selector reads another branch
export function selectRunAgent(state: RootState, runId: string): Agent | undefined {
	const run = state.runs.byId[runId];
	return run ? state.agents.byId[run.agentId] : undefined;
}
```

- **When a named selector already returns the value, use it.** Do not write the same read a second time beside it.
- **When none does, read the state inline or add a named selector, whichever is simpler to read.** Both are fine. A selector that only wraps one slice read for one caller makes the code harder to follow, so do not add one for the sake of a boundary.
- **Reading is free; changing is not.** State changes only through an action, whoever reads it.

## Plain Function vs Memoised — the Mechanical Choice

When you DO write a named selector, the choice between plain function and `createSelector` is mechanical.

**Plain function selectors** — for direct slice reads, lookups by key, and primitives computed without walking a collection. These return either a reference that already lives in state (passes `===` against itself until the reducer reassigns it) or a primitive. The body costs a property lookup, so running it on every action is free.

```typescript
// Direct slice read — same array reference until reducer reassigns
export const selectDemos = (s: RootState) => s.demos.items;

// Lookup by key — returns an existing object reference
export const selectDemoById = (s: RootState, id: string) =>
	s.demos.byId[id] ?? null;

// Primitive from a field — no walk
export const selectDemoCount = (s: RootState) => s.demos.items.length;
export const selectIsLoaded = (s: RootState) => s.demos.status === 'loaded';
```

**Memoised selectors** — for anything that walks a collection or builds a new value. A selector that builds an array or object returns a new reference on every call, so without memoisation every consumer re-renders on every store update — including dispatches that touched a totally unrelated branch. A selector that walks a collection and returns a primitive causes no re-render, but un-memoised it repeats the walk on every action in the app; memoised, it walks only when its inputs changed.

```typescript
import { createSelector } from '@reduxjs/toolkit';

// Cheap input selectors (not exported)
const selectItems = (s: RootState) => s.demos.items;
const selectById  = (s: RootState) => s.demos.byId;

// A total: walks the collection, returns a primitive
export const selectHiddenCount = createSelector(
	[selectItems, selectById],
	(items, byId) => items.filter((id) => byId[id].hidden).length,
);

// Keys resolved to items, for a consumer that needs the whole collection at once
// (a chart, an export, a listener). A rendered list does not use this: its parent
// reads the keys and each row reads its own item.
export const selectAllDemos = createSelector(
	[selectItems, selectById],
	(items, byId) => items.map((id) => byId[id]),
);
```

A selector may derive a total, a flag or a label, and may resolve keys to items. It does not filter, search or sort the list a view iterates: that list is `filteredItems`, computed by a listener and stored (state-shape.md → Pre-computed Projections).

## The "Do I Need to Memoise?" Test

Answer **yes** if any are true:
- The body walks a collection: `.map / .filter / .slice / .concat / .flat / .reduce / .find / .some / .every / .includes`, `Object.keys / values / entries`, or a loop. This holds even when the result is a primitive.
- The body returns a `{ ... }` or `[ ... ]` literal built on the fly
- The body spreads (`{ ...x }` or `[ ...x ]`) to produce its return value
- The body returns a function

Answer **no** (plain function selector OR inline `useAppSelector` arrow) for:
- Direct slice read: `(s) => s.x.y`
- Lookup by key: `(s, id) => s.x.byId[id]`
- Primitive from a field: `(s) => s.items.length` or `(s) => s.x.status === 'loaded'`
- Conditional choice between existing refs: `(s) => s.demos.byId[s.current.shorthand] ?? s.demos.items[0]`

Never wrap a "no" in `createSelector`. It returns the same result as the plain read and adds a cache lookup.

## React 19 / React Compiler — Does It Replace `createSelector`?

No. The React Compiler memoises inside the component body; `useSelector`'s equality check happens BEFORE the component re-renders, at the store-subscription layer. The two operate on different sides of the equality check — `createSelector` is still essential under React 19. (And avoid `useMemo` / `useCallback` in components under React 19 — let the compiler handle component-internal memoisation.)

## Parametric Selectors Are Safe by Default

Parametric selectors are safe by default: reselect 5 (bundled with RTK 2.x) sets `argsMemoize` to `weakMapMemoize`, so each argument keeps its own cache slot and sibling components calling `selectX(state, idA)` and `selectX(state, idB)` do not evict each other. No special setup needed:

```typescript
export const selectDemoTags = createSelector(
	[(s: RootState, id: string) => s.demos.byId[id],
	 (s: RootState, id: string) => s.demos.tagsByDemo[id]],
	(demo, tags) => tags.map((t) => `#${t}`),
);
// Each id keeps its own slot in the cache. Safe.
```

## Inputs Are the Fields You Read, Not the Branch — the Stable Reader

A memoised selector's input selectors name **exactly the fields the result depends on**, never the branch they live in. A selector whose input is `(s) => s.diagnostics` recomputes on every clock tick and every touch sample, because the branch object changes even when the eight verdicts it reads do not — and every component holding it re-renders with it. No component selects a whole branch.

When several callers (a results list, a listener, a pure helper) want a *lookup* rather than a value, return a **stable reader function**: memoised on its inputs, it hands back the same function until one verdict changes, and the function itself keeps the `(id) => …` API:

```typescript
// store/diagnostics/diagnostics.selectors.ts (excerpt)
import { createSelector } from "@reduxjs/toolkit";
import { ALL_CHECKS } from "./types";
import type { CheckId, Verdict } from "./types";

/** One input per check: the verdict and nothing else. */
const verdictInputs = ALL_CHECKS.map(
	(id) => (state: RootState): Verdict | null => state.diagnostics.checks[id].verdict,
);

/** A reader of any check's verdict, stable until one of them changes. */
export const selectVerdictOf = createSelector(verdictInputs, (...verdicts): ((id: string) => Verdict | null) => {
	const byId = new Map<CheckId, Verdict | null>(ALL_CHECKS.map((id, index) => [id, verdicts[index] ?? null]));
	return (id) => (isCheckId(id) ? (byId.get(id) ?? null) : null);
});
```

```typescript
// in a component
const verdictOf = useAppSelector(selectVerdictOf);
// … verdictOf("touchscreen")
```

The test from above still applies — the reader is a fresh closure, so it *must* be memoised — and the input list is what makes the memo worth having.
