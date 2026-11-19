# Creating a Branch — End-to-End

## When to read this
- Adding a brand-new feature branch to the store
- Onboarding to the Ripe store layout for the first time
- Need a complete walkthrough from empty folder to registered, hydrating branch

## What's covered
- The 8 steps from empty folder to working branch
- File-by-file templates for `types.ts`, `actions.ts`, `reducer.ts`, `api/`, `listener.ts`
- How to register the new branch in the root `store.ts` and `listener.ts`

For deeper coverage of any step:
- State design → [state-shape.md](state-shape.md)
- Action naming and payload rules → [action-payloads.md](action-payloads.md)
- Listener patterns (single, matcher, debounce, error handling, preemptive hydration) → [listeners.md](listeners.md)
- Which tests the branch needs → [testing.md](testing.md)

---

## Step 0: State Composition is a Human Decision

**Before writing any code for a new feature, decide the state composition with the project owner.** Every later step is mechanical once it is settled.

What "decide the state composition" means:
- Which branch owns the new data? (Existing branch? New branch? `app` if cross-cutting?)
- What's the shape — does the data need the dual-structure pattern (`items` + `byId`)? A status? A filtered projection (`filteredItems`)?
- What's the lifecycle — fetched on route enter? On app boot? On user action?
- What's already in adjacent branches that should NOT be duplicated?
- Where do the listeners live — same branch as the data, or cross-branch per the standard rule?
- What's already in the URL? (Selection IDs, mode flags, filter values — see [building-ripe-routing → Routes Are Feature Affordances](../building-ripe-routing/SKILL.md#routes-are-feature-affordances--design-them-early). State remains the source of truth; a listener updates it from URL changes.)

**Process:** present the proposed composition to the project owner in writing — a short markdown plan, an HTML mockup, or a verbal walkthrough. Get explicit approval. Only then start the file-by-file work in Steps 1–8 below.

If a spec or interview workflow preceded this task, Step 0 is a *read* of those decisions, not a second interview — a spec is a record of decisions already made. If nothing preceded it, Step 0 IS the interview.

**With nobody to ask.** An agent that runs unattended does not stop at Step 0 and does not skip it. It makes each decision above itself, writes each one with its reason in the project's decision log, and lists it in the hand-off as an open owner question. The owner reviews the list later; the work continues meanwhile.

**The `app` branch — for cross-cutting state.** If the answer to "which branch?" is "this doesn't fit any domain entity", the cross-cutting bucket is `app` — state with a session lifecycle that's orthogonal to every domain branch: online status, locale, theme, clipboard intents, session boot status, app-init readiness. Don't put cross-cutting state in `ui` (that's transient view state) or wedge it into a domain branch (wrong owner).

---

## The 8 Steps

1. Create `store/<feature>/` folder
2. `types.ts` — state shape + payload interfaces
3. `<feature>.actions.ts` — `createAction` per event
4. `<feature>.reducer.ts` — default state + assignment cases
5. `api/<verb><Feature>.ts` — fetch + format response (one file per verb; every side effect of the branch — see [api.md](api.md))
6. `<feature>.listener.ts` — `Listener[]` with business logic + error handling
7. `__tests__/` — branch tests, reducer test at minimum (see [testing.md](testing.md))
8. Register in root `store.ts` (reducer) and `listener.ts` (listener)

---

## Step 1: Folder Layout

```
store/
└── products/
	├── api/
	│   ├── fetchProducts.ts
	│   ├── monitoring.ts
	│   └── updateProduct.ts
	├── __tests__/
	│   └── products.reducer.test.ts
	├── types.ts
	├── products.actions.ts
	├── products.reducer.ts
	├── products.selectors.ts        # Optional, only if needed
	└── products.listener.ts
```

Tests always live in `__tests__/` — never alongside source files. Imports use `../` to reach the parent.

---

## Step 2: `types.ts`

State shape, domain types, and payload interfaces all live here, in the branch's own terms, never a client's (see [api.md → The App's Own Types](api.md#the-apps-own-types)). See [state-shape.md](state-shape.md) for design rules (dual structure, status values, defaults, projections).

```typescript
// store/products/types.ts
import type { LoadingState } from '@/store/types';

export interface Product {
	id: string;
	name: string;
	price: number;
	imageUrl: string;
}

export interface ProductsState {
	status: LoadingState;
	items: string[];                // canonical IDs in server order
	byId: Record<string, Product>;  // O(1) lookup
}

// One payload interface per data-bearing action
export interface FetchProductsSuccessPayload {
	items: string[];
	byId: Record<string, Product>;
}

export interface FetchProductsFailurePayload {
	error: string;
}
```

---

## Step 3: `<feature>.actions.ts`

See [action-payloads.md](action-payloads.md) for the full rules and naming guidance.

```typescript
// store/products/products.actions.ts
import { createAction } from '@reduxjs/toolkit';
import type {
	FetchProductsSuccessPayload,
	FetchProductsFailurePayload,
} from './types';

export const fetchProducts = createAction('products/fetchProducts');
export const fetchProductsSuccess = createAction<FetchProductsSuccessPayload>('products/fetchProductsSuccess');
export const fetchProductsFailure = createAction<FetchProductsFailurePayload>('products/fetchProductsFailure');
```

---

## Step 4: `<feature>.reducer.ts`

Reducers are storage: they assign payload fields and do mechanical care-taking only (dedupe a push, cascade-delete satellites, store the `filteredItems` list a listener computed). Decisions and API calls belong to listeners (SKILL.md Cardinal Rule 2). The reducer file always declares the branch's `defaultState`.

```typescript
// store/products/products.reducer.ts
import { createReducer } from '@reduxjs/toolkit';
import { LOADING_STATES } from '@/store/types';
import type { ProductsState } from './types';
import {
	fetchProducts,
	fetchProductsSuccess,
	fetchProductsFailure,
} from './products.actions';

const defaultState: ProductsState = {
	status: LOADING_STATES.idle,
	items: [],
	byId: {},
};

export const productsReducer = createReducer(defaultState, (builder) => {
	builder
		.addCase(fetchProducts, (state) => {
			state.status = LOADING_STATES.loading;
		})
		.addCase(fetchProductsSuccess, (state, action) => {
			state.status = LOADING_STATES.loaded;
			state.items = action.payload.items;
			state.byId = action.payload.byId;
		})
		.addCase(fetchProductsFailure, (state) => {
			state.status = LOADING_STATES.error;
		});
});
```

---

## Step 5: `api/<verb><Feature>.ts`

One file per API verb. Each file:
- Calls the API
- Validates the response
- **Formats the response to match the state shape** (so the reducer can do straight assignment)
- Is the only place in the branch that imports the client's types (`ProductEntity` below); everything else uses the branch's own `Product`

```typescript
// store/products/api/fetchProducts.ts
import { api } from '@/lib/modules/api';   // the deep client lives in lib/modules; this file is the branch's front
import type { ProductEntity } from '@/lib/modules/api';   // the service's shape: imported here, and nowhere else in the branch
import type { FetchProductsSuccessPayload, Product } from '../types';

export async function fetchProducts(): Promise<FetchProductsSuccessPayload> {
	const response = await api.products.list();

	if (!response || response.status !== 'OK') {
		throw new Error(response?.errorMessage ?? 'Failed to fetch products');
	}

	return formatProducts(response.entities);
}

function formatProducts(entities: ProductEntity[]): FetchProductsSuccessPayload {
	if (!entities) {
		return { items: [], byId: {} };
	}

	return {
		items: entities.map((e) => e.id),
		byId: entities.reduce<Record<string, Product>>((acc, e) => {
			acc[e.id] = {
				id: e.id,
				name: e.displayName,
				price: e.priceInCents / 100,
				imageUrl: e.imageUrl ?? '',
			};
			return acc;
		}, {}),
	};
}
```

The reducer never sees raw API shape. By the time `fetchProductsSuccess` reaches it, the payload is already in `items` / `byId` form. When the service renames `displayName`, `formatProducts` changes and nothing else does.

This folder is the **only** place the branch touches the outside world — network, storage, a device, a native bridge — and its only caller is the branch's listener. An api function that a second branch needs moves to `src/shared/api/` with its formatter; it is not copied. A component never imports from `api/`. The rule, the grep that checks it, and the shapes for shared hardware are in [api.md](api.md).

---

## Step 6: `<feature>.listener.ts`

Listeners hold all business logic — API calls, decisions, orchestration, error handling. See [listeners.md](listeners.md) for the full pattern catalog (single-action, matcher, debounce, cross-branch, preemptive hydration).

```typescript
// store/products/products.listener.ts
import type { Listener } from '@/store/types';
import {
	fetchProducts,
	fetchProductsSuccess,
	fetchProductsFailure,
} from './products.actions';
import { fetchProducts as fetchProductsApi } from './api/fetchProducts';
import { reportError } from '@/shared/api/monitoring';

export const listener: Listener[] = [
	{
		actionCreator: fetchProducts,
		effect: async (_, { dispatch, getState }) => {
			const shopId = getState().shop.id;

			if (!shopId) {
				dispatch(fetchProductsFailure({ error: 'No shop selected' })); // expected: noShop
				return;
			}

			try {
				const payload = await fetchProductsApi();
				dispatch(fetchProductsSuccess(payload));
			} catch (err) {
				reportError('products/fetchProducts', err);
				dispatch(fetchProductsFailure({ error: 'Failed to fetch products' }));
			}
		},
	},
];
```

For data the page needs at render time, prefer **preemptive hydration via `setLocation`** (the listener fires when the user navigates to the page) over having the component dispatch on mount. See [listeners.md](listeners.md#pattern-5-preemptive-hydration-via-setlocation).

---

## Step 7: `__tests__/` — Tests

Which test files the new branch ships with and what they must cover: [testing.md](testing.md). How to write each kind of test: the `building-ripe-tests` skill.

---

## Step 8: Register in Root Files

The branch isn't live until both the reducer and the listener are registered.

**`store/store.ts`** — add to the exported `reducer` map. `RootState` is `StateFromReducersMapObject<typeof reducer>`, so it grows with the map; `makeStore`'s `preloadedState` accepts the new branch in a snapshot from that moment on:

```typescript
import { productsReducer } from './products/products.reducer';

export const reducer = {
	// ...existing branches
	products: productsReducer,
};
```

**`store/listener.ts`** — add to the `listeners` array:

```typescript
import { listener as productsListener } from './products/products.listener';

const listeners: Listener[][] = [
	// ...existing listener arrays
	productsListener,
];
```

Full templates for these root files: see [store-templates.md](../ripe-init/store-templates.md).

---

## Quick Verification

Before considering the branch done:

- [ ] Reducer `if`s guard data invariants only; no API calls, no business decisions
- [ ] Every data-bearing action has an `interface` payload in `types.ts`
- [ ] State has complete defaults — no `undefined`
- [ ] Collections use the dual structure (`items` + `byId`)
- [ ] Status uses `LOADING_STATES.*`, not bare strings
- [ ] Every failure path reports, then dispatches the failure action, or is marked `// expected: <reason>` (SKILL.md → Reporting failures)
- [ ] Tests exist in `__tests__/`
- [ ] Reducer registered in the `reducer` map in `store.ts`
- [ ] Listener registered in the `listeners` array in `listener.ts`
- [ ] Every side effect is in `api/`, called only from the listener; the api grep is clean
- [ ] No `as` anywhere in the branch — `.match` narrows payloads, predicates narrow unknowns
- [ ] No `useEffect` in components fetching this branch's data
- [ ] Lint passes from the repo root, the way CI runs it
