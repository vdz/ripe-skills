# The Router, the Routes and the Bridge

## When to read this

- A new project needs its router.
- A feature needs a new page.
- You must know what the bridge and the `router` branch do.

`ripe-init` writes each file of this guide. After that, the only file that changes is `src/router/routes.tsx`.

## To add a page

1. Write the address of the page first: [SKILL.md → Design the addresses first](SKILL.md#design-the-addresses-first).
2. Add one route to the `children` of the root route in `src/router/routes.tsx`: its `path` and its `element`.
3. Add the entries of `setLocation` to the listener of the branch that owns the data of the page: [address-to-state.md](address-to-state.md).
4. Write the component of the page. It reads the state.

The route of a journey ends with `/*`: [building-ripe-flows → journey-address.md](../building-ripe-flows/journey-address.md).

## Rules

### The router is made one time, before the store

**Why:** a router that is made when its module is imported is an import of each listener that navigates, and that import closes the cycle of why 4. A router that a component gives to the store is not there before the component mounts.
**Rule:** `src/router/router.ts` exports the function `createAppRouter()`, and no router object. `src/main.tsx` calls it one time, and then calls `makeStore(router)`. The store gives the router to each listener as `api.extra.router`. `<RouterProvider>` renders the same object.
**Check:** `ROUTING-M-LISTENER-ROUTER-IMPORT`
**Code:** `ripe-init` → `files/router/router.ts`, `files/main.tsx`; `files/store/types.ts` — `ListenerExtra`.

### One hook gives the location to the store

**Why:** a listener can read the address only if each change of it is an action. Two places that dispatch it give two actions for one change.
**Rule:** the shipped hook `useLocationBridge` reads `useLocation()` and dispatches `setLocation({ location })` in one effect. `App`, the element of the root route, calls it one time. The payload is the whole `Location`: the pathname, the search text, the hash and the state of the history entry. No other code reads `useLocation()` or dispatches from an effect on the location.
**Check:** `ROUTING-M-URL-DERIVED-STATE` — the search for `useLocation()` outside the hook.
**Code:** `ripe-init` → `files/hooks/useLocationBridge.ts`; `files/components/App/App.tsx`; `files/components/App/__tests__/App.test.tsx`.

### The `router` branch holds the last location

**Why:** a listener that runs for a different action must be able to read where the user is.
**Rule:** `src/store/router/` has one action, `setLocation`, and one field, `location`. The field is `null` before the first `setLocation`.
**Check:** the type check.
**Code:** `ripe-init` → `files/store/router/` — the three files and the test.

## Next

- The address comes into the state: [address-to-state.md](address-to-state.md)
- The app moves the address: [navigation.md](navigation.md)
