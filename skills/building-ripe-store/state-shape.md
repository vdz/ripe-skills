# State Shape Design Reference

## When to read this
- Designing the state shape for a new branch
- Adding a collection (lists, lookups, filters, search)
- Picking defaults — what should be `null`, what should be `[]`, what `LOADING_STATES.idle`
- Adding a filtered/searched/sorted view (the optional `filteredItems` pattern)
- Deciding what belongs in state vs. in a selector

## Contents
- Six rules for state structure
- Dual structure pattern
- Status values
- UI state vs app state
- What belongs in state vs selectors
- Read, don't mirror
- An object with a record inside, never a bare record
- Default state requirements
- Resume is `preloadedState`
- Full branch example

## Six Rules for State Structure

1. **Single source of truth** — data lives in one place, referenced by ID elsewhere. Duplicated data drifts: two copies means two writers. One canonical copy plus ID references means a single write is seen everywhere.
2. **Reflects what's shown** — store what the UI displays, not raw API shapes or intermediate computations; those get formatted in the api layer or, for a total or a flag, derived in selectors, so state stays a clean mirror of the screen, in the branch's own types and never a client's (see [api.md → The App's Own Types](api.md#the-apps-own-types))
3. **Optimized for access** — arrays for order, objects for O(1) lookup
4. **Cache on mutation, not read** — compute at write time, not render time
5. **Features own their branch** — `cart` owns `cart`, `user` owns `user`. Ownership and blast-radius stay obvious: changing a feature's shape touches only its files, and the branch name answers "where does this state live?"
6. **Always has defaults** — no `undefined` states; always define a full default, so the shape is knowable from `defaultState` alone and selectors never need `?.` guards (see [Default State Requirements](#default-state-requirements))

## Dual Structure Pattern

Every collection uses both an array (for order) and an object (for lookup):

```typescript
interface ProductsState {
	status: LoadingState;
	items: string[];              // IDs: ['p1', 'p3', 'p2']
	byId: Record<string, Product>; // Data: { p1: {...}, p2: {...}, p3: {...} }
}
```

Why both?
- `items` preserves server-defined order; sorting is just `items.sort(...)`
- `byId` gives O(1) access — `byId[id]` vs `items.find(i => i.id === id)`
- Adding, updating, and removing are all O(1)

### One source of truth, and the structures that assist it

`byId` is the one source of truth for an item. Every other structure a branch keeps about its items is an **assisting structure**: `items` for order, and any further record of items: a grouping by another key (`itemsByAgent`), a filtered or sorted list (`filteredItems`). Three rules keep them honest:

1. **An assisting structure holds keys, never the item.** Nothing in state holds a second copy of an item or of one of its fields: not another branch, not a per-screen slot, not a flow's step data. A journey that follows a run stores `runId` and reads the run through the runs selectors; it does not store `runStatus` or `spendUsd` beside it.
2. **A reducer keeps `items` together with `byId`, mechanically.** The case that adds an item to `byId` also pushes its key to `items`; the case that removes it removes the key from `items` and from every other record that holds it. No decision is involved, so it is reducer work, and it happens in the same case so the two cannot drift.
3. **Every other record of items is computed by a listener and stored by a reducer.** Which items belong to a record is business logic, whether the record is a grouping (`itemsByAgent`), a filtered, searched or sorted list (`filteredItems`), or a record that spans branches. The listener computes it and dispatches it ([below](#pre-computed-projections-filtereditems)); the reducer assigns it. The record holds keys only, and whoever needs the items reads each one by its key, directly from the branch that owns it. The listener computes and dispatches before its first `await`, so the record is current in the same turn as the change that caused it.

### Rendering in order:
```typescript
state.products.items.map((id) => state.products.byId[id])
```

### Lookup:
```typescript
const product = state.products.byId[productId];
```

### Adding a new item:
```typescript
// Reducer case for addProduct
.addCase(addProduct, (state, action) => {
	state.items.push(action.payload.id);
	state.byId[action.payload.id] = action.payload.product;
})
```

### Removing:
```typescript
// Reducer case for removeProduct
.addCase(removeProduct, (state, action) => {
	state.items = state.items.filter((id) => id !== action.payload.id);
	delete state.byId[action.payload.id];
})
```

## Status Values

Use a consistent set across all branches. Define enum-like values as a `const` hashmap with a derived type — not a TS `enum`, not a bare string union:

```typescript
export const LOADING_STATES = {
	idle: 'idle',
	loading: 'loading',
	loaded: 'loaded',
	error: 'error',
} as const;

export type LoadingState = typeof LOADING_STATES[keyof typeof LOADING_STATES];
```

Why the const hashmap pattern:
- No runtime reverse-mapping (TS `enum` quirk)
- Tree-shakeable — unused keys drop out
- Iterable: `Object.values(LOADING_STATES)`
- One source for both the value (for use in code) and the type (for use in interfaces)

Apply the same pattern to any enum-like type — filter values, status values, role types, etc.

In the state shape:
```typescript
interface ProductsState {
	status: LoadingState;  // not isLoading:boolean — covers all 4 states
	// ...
}
```

UI reacts to status:
```typescript
if (status === LOADING_STATES.loading) return <Spinner />;
if (status === LOADING_STATES.error) return <ErrorMessage />;
if (status === LOADING_STATES.idle) return null;
// status === LOADING_STATES.loaded — render content
```

## Pre-computed Projections (`filteredItems`)

> Optional pattern — apply when the view shows a filtered, searched, or sorted projection of a collection. Skip it for branches with no filter UI.

When a view renders a derived list (filter, search, sort), the list is stored as a `filteredItems` array alongside `items`. The view iterates `filteredItems` and never recomputes; no selector computes it either:

```typescript
interface ProductsState {
	status: LoadingState;
	items: string[];               // canonical IDs in server order
	byId: Record<string, Product>;
	filteredItems: string[];       // the list the view renders — computed by the listener
	filter: ProductFilter;
}
```

```typescript
// View
state.products.filteredItems.map((id) => state.products.byId[id])
```

**The listener filters; the reducer stores the result.** Which items match is business logic, and it grows (search over several fields, combined filters, facts from another branch). So it is a listener's job. One listener entry matches every action that can change the list, reads the state after the reducers ran, computes the list with a pure helper, and dispatches it. The reducer case assigns it.

```typescript
// products.listener.ts
{
	matcher: isAnyOf(filterChanged, searchChanged, fetchProductsSuccess, productRemoved),
	effect: (_, { dispatch, getState }) => {
		const { items, byId, filter } = getState().products;
		dispatch(productsFiltered({ filteredItems: filterProducts(items, byId, filter) }));
	},
},

// products.reducer.ts
.addCase(filterChanged, (state, action) => {
	state.filter = action.payload.filter;       // stores the filter; does not filter
})
.addCase(productsFiltered, (state, action) => {
	state.filteredItems = action.payload.filteredItems;
})
```

`filterProducts` is a pure helper in `lib/utils/`, tested by itself. No reducer calls it.

**The list holds keys, never copies of the items.** `byId` is the one source of truth for an item, and any part of the app can reach it by its key. So `filteredItems`, and any other list or index a feature keeps, holds keys only. State never holds a second copy of an item: not in a filtered list, not in another branch, not in a per-screen slot. If a branch seems to need another branch's item, it stores the key and reads the item through that branch's selector.

**When the filter needs another branch's facts,** nothing changes: the same listener also matches that branch's actions and reads that branch through its selectors. The list of agents with a run in progress is recomputed by the agents listener when a run changes; the agents reducer still only stores the list it is given. Do not move the list into a selector because "the reducer cannot see the other branch".

**A grouping is the same pattern.** A record of items by another key (`runsByAgent: Record<string, string[]>`) is computed by a listener that matches every action that can change it, and stored by one reducer case. It holds the items' keys; the component that renders a group reads each item by its key from the branch that owns it.

This is the "Cache on mutation, not read" rule applied to projections: the work is done once, when something changes, and the view stays dumb.

**Naming.** `items` / `filteredItems` are the defaults. When a more specific noun fits the branch, rename consistently — `products` / `filteredProducts`, `orders` / `filteredOrders`. Never `ids` / `filteredIds`.

**When to use it.** Views that render a filtered, searched, or sorted slice of a collection.

**When not to.** A branch with no filter/search/sort UI can render `items.map((id) => byId[id])` directly. Don't add `filteredItems` preemptively — add it the moment a filter, search, or sort is introduced.

## UI State vs App State

Both live in the global store — but in different branches:

```typescript
// app/ branch — core application state
app: {
	loaded: boolean;
	online: boolean;
	language: Language;
}

// ui/ branch — ephemeral UI state
ui: {
	dialogs: { clearCart: { show: boolean } };   // one declared entry per application-wide dialog
	activeTab: TabId;
	contextMenus: Record<string, { show: boolean }>;
}

// feature branches — domain data
products: { status, items, byId }
cart: { items, byId, show }
user: { profile, preferences }
```

Do not use `useState` for a dialog's `show` or for `activeTab` — they belong in the `ui` branch because:
- Other components may need to know about them
- They should be inspectable for debugging
- They follow the same predictable data flow

**Which branch holds a dialog's open state.** The test is the dialog's reach, not its topic:

- **Application-wide UI goes in `ui`.** A confirmation, a modal or an overlay that blocks the whole application is a fact about the screen, even when its subject is one domain entity. "Stop this order?" blocks everything, so its open state is `ui` state.
- **Local UI may stay in its domain branch.** An element that does not block the application and is not global (an inline expander in a row, a popover or a panel inside one screen) keeps its state beside the data it shows, as one declared field per element (`runs.filterMenuOpen: boolean`) with its own open and close actions. Do not write one generic slot for them (`ui.openPanel: 'filter' | 'sort' | null`), for the same reason as dialogs below.

If the project has no `ui` branch yet, the first application-wide dialog creates it. A missing branch is not a reason to keep the dialog in a domain branch. Only the open state moves: the operation the dialog confirms, and its progress and failure, stay in the domain branch.

Declare each dialog as its own named entry, with its own fields and its own open and close actions. Do not write one generic slot (`ui.dialog = { kind, payload }`): a `kind` field hides which dialogs exist and pushes a lookup into whoever reads it.

```typescript
// ui/ branch — one declared entry per application-wide dialog
ui: {
	dialogs: {
		cancelOrder: { show: boolean; orderId: string | null };
		clearCart: { show: boolean };
	};
}
```

The dialog's entry holds only what the screen needs to draw it. The operation it confirms (the request, its progress, its result) stays in the domain branch, started by a listener on the dialog's confirm action.

The **theme** is `ui` state too — `ui.theme: ThemeName` with a `themeChanged` action — rendered by one selector as a class on the App root (`selectThemeClassName(state) → "theme-<name>"`). No component toggles a class on `<html>`; see `building-ripe-components/styled.md` for how the class reaches the CSS.

And the rule has no "UI-only" escape hatch: **nothing a component shows is component state.** A check's phase (explainer / running), the countdown it draws, the cells the customer has painted, which key has been pressed — each is a field on the branch that owns the check (`progress`, `clock`), written by a listener, selected by the component. If it is on screen, it is in the store.

## What Belongs in State vs Selectors

**In state:** raw data, fetched from server, user inputs

**In selectors:** computed values and derived data: a total, a flag, a label, keys resolved to items. A filtered, searched or sorted list that a view iterates is state (`filteredItems`), computed by a listener — see Pre-computed Projections above

```typescript
// ❌ Wrong — computed value in state
state.cart.totalPrice = items.reduce(...)
state.cart.itemCount = items.length

// ✅ Correct — computed in selectors
// Walks the collection, so it is memoised: it runs only when items or byId change
export const selectCartTotal = createSelector(
	[(state: RootState) => state.cart.items, (state: RootState) => state.cart.byId],
	(items, byId) => items.reduce((sum, id) => sum + (byId[id]?.price ?? 0), 0),
);

// Reads a field, so it is a plain read
export const selectCartItemCount = (state: RootState) =>
	state.cart.items.length;
```

For how to write those selectors — inline vs named, plain function vs memoised — see [selectors.md](selectors.md).

## Read, Don't Mirror

A count or a flag the store already owns is **read**, never copied into a second field or a hook's local counter. A retry control reads `check.attempt`; it does not keep its own `retries`. A "which attempt is this?" label selects the same field. Two writers for one fact is the drift rule 1 exists to prevent, and a mirrored copy is a second writer.

Values that are *computed* from state — "how many checks remain", "is this the last camera step" — are pure helpers in `lib/utils/` or memoised selectors, not fields. The test is the same as rule 4's converse: if a reducer would have to keep it in step with another field on every action, it is derived, and derived means selector.

## An Object With a Record Inside, Never a Bare Record

A branch whose payload is a lookup — checks by id, panels by id — is still an **object** with the record as a named field:

```typescript
// ✅ store/diagnostics/types.ts
export interface DiagnosticsState {
	/** Every check the journey can run, present from the first render with a literal idle default. */
	checks: Record<CheckId, CheckState>;
}

// ❌ export type DiagnosticsState = Record<CheckId, CheckState>;
```

A sibling field can then join without a migration, a selector never has to ask whether a key exists (every id is declared with its default), and the branch reads like every other branch. When the ids are a closed set, declare them as an `as const` map in `types.ts` and derive the union — `INTERACTIVE_CHECK`, `CheckId`, `isCheckId(value)` — so the record is total.

**One bridge between branches.** When a branch keys off another branch's vocabulary (a flow step that *is* a check), exactly one predicate names the bridge — `isInteractiveCheck(stepId): stepId is InteractiveCheck` — and no other code compares the two id spaces. Ordering stays where it is owned (the flow's step list); the lookup branch holds no order of its own.

## Default State Requirements

Every branch must have complete defaults — no `undefined`:

```typescript
const defaultState: ProductsState = {
	status: LOADING_STATES.idle,   // not undefined
	items: [],                     // not undefined
	byId: {},                      // not undefined
};
```

For optional data:
```typescript
interface UserState {
	status: LoadingState;
	profile: UserProfile | null;  // null, not undefined
}

const defaultState: UserState = {
	status: LOADING_STATES.idle,
	profile: null,                 // explicitly null
};
```

**Parameters are defaults too.** Whatever tunes a branch's behaviour — a check's window, its retry ceiling, its grid, the journey's shared timeout and skip flag, a voucher's validity — is declared in the same literal, never in a parallel config module a resolver reads at runtime. The reducer is the declaration of its branch: a reader opens it and sees how a check behaves, in devtools and in a test's `preloadedState` alike, instead of following a resolver into a second file.

```typescript
// store/diagnostics/diagnostics.reducer.ts (excerpt)
/** How a check starts: idle, with nothing recorded, tuned by its parameters. */
function idleCheck(params: CheckParams | null): CheckState {
	return { status: "idle", verdict: null, payload: null, attempt: 0, clock: IDLE_CLOCK, progress: null, params };
}

export const initialState: DiagnosticsState = {
	checks: {
		touchscreen: idleCheck({ kind: "touchscreen", cellSize: 67, windowMs: 30_000, retryWindowMs: 10_000, maxRetries: 1, /* … */ }),
		cameraBack: idleCheck({ kind: "camera", cameraSource: "back", testTimeoutMs: 5_000, numberOfObjectsToFind: 3, /* … */ }),
		battery: idleCheck(null),    // a background check has no parameters
		// …
	},
	sharedTimeoutMs: 20_000,
	allowTestSkip: false,
};
```

`params` is discriminated by `kind` the way `progress` is, so a listener narrows it with the same predicate and a screen selects it (`selectTouchscreenParams(state, step)`). **No case writes it.** Every case that restarts a check goes through `resetCheck(previous)`, which spreads the previous record — `params` included — and sets only the run fields back to idle; a case that assigns `params` or spells a `params:` key outside `initialState` is a finding (`STORE-M-CASE-WRITES-PARAMS`). An override arrives as `makeStore`'s `preloadedState` — the seam resume already uses — never as an action. The ranges a value must sit inside live in `store/limits.ts`: a reducer test asserts the shipped defaults are inside `LIMITS`, and whatever merges a client override clamps once at that boundary. Nothing on the read path clamps.

## Resume Is `preloadedState`

Persisting a session is a listener's job (a `persistenceListener` that watches the actions worth saving and writes a snapshot through `store/persistence/api/storage.ts`). A storage front that more than one branch calls lives in `src/shared/api/` instead: a journey's `saveJourney` / `forgetJourney` are always in `src/shared/api/journeyStorage.ts`, because every journey uses them ([building-ripe-flows → engine.md](../building-ripe-flows/engine.md#surviving-a-refresh)). Reading it back is the **boot's** job, once: `makeStore(router, restoreFrom(await readSavedSession()))`. Resume needs no restore action: the snapshot is `preloadedState`, and the reducers' defaults fill whatever it omits. See [SKILL.md → The Store Root](SKILL.md#the-store-root-reducer-map-rootstate-makestore).

Two consequences for state design:

- **A snapshot is `Partial<RootState>`.** Every branch it omits starts from its reducer's default, so defaults (rule 6) are also the resume contract.
- **The codec fills in what is never saved.** A running clock, an in-flight status, an open camera do not survive a reload; `restoreFrom` writes their idle defaults (`IDLE_CLOCK`, `status: "idle"`) into the snapshot so the store never starts mid-flight. Export those defaults from the reducer file so the codec and the reducer cannot disagree.

## Full Branch Example

```typescript
// store/orders/types.ts
export interface Order {
	id: string;
	status: 'pending' | 'processing' | 'complete' | 'failed';
	total: number;
	createdAt: string;
}

export interface OrdersState {
	status: LoadingState;
	items: string[];
	byId: Record<string, Order>;
	activeOrderId: string | null;
}

export interface FetchOrdersSuccessPayload {
	items: string[];
	byId: Record<string, Order>;
}

export interface SetActiveOrderPayload {
	orderId: string;
}
```

```typescript
// store/orders/orders.reducer.ts
const defaultState: OrdersState = {
	status: LOADING_STATES.idle,
	items: [],
	byId: {},
	activeOrderId: null,
};

export const ordersReducer = createReducer(defaultState, (builder) => {
	builder
		.addCase(fetchOrders, (state) => {
			state.status = LOADING_STATES.loading;
		})
		.addCase(fetchOrdersSuccess, (state, action) => {
			state.status = LOADING_STATES.loaded;
			state.items = action.payload.items;
			state.byId = action.payload.byId;
		})
		.addCase(fetchOrdersFailure, (state) => {
			state.status = LOADING_STATES.error;
		})
		.addCase(setActiveOrder, (state, action) => {
			state.activeOrderId = action.payload.orderId;
		});
});
```
