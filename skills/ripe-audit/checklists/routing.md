# Routing Checklist — against `building-ripe-routing`

---

## ROUTING-H-IDEM — setLocation listener branch without idempotency guard

**Rule source:** building-ripe-routing/address-to-state.md → "An entry of `setLocation` dispatches only when the state says something different"; "Leaving a page is read from the state and the new address"
**Severity:** H
**Heuristics:**
```
rg -nU 'actionCreator:\s*setLocation' src/store
```
For each hit, read the effect body. Flag any `dispatch(` call inside the effect that ISN'T preceded (in the same conditional branch) by a state-comparison guard. Also flag the inverse: a `state.x.y === ...` comparison followed by no early return — the next conditional branch may double-fire.
A call of an `api/` function that is safe to repeat (the shipped `watchDevices` / `unwatchDevices` form) is not a dispatch, and it is not a finding.
**False positives:** none. A dispatch that is "safe to repeat" is a finding also: the rule has no exception.
**Fix template:** Compare the value that the address names with the value in the state, and return when they agree. Put each `dispatch(...)` after that comparison. Copy `A SELECTION FROM THE ADDRESS` of `building-ripe-store/examples/store/devices/devices.listener.ts`.

---

## ROUTING-H-COMPONENT-FETCH — Component fetches data on mount

**Rule source:** building-ripe-store/listeners.md → "A listener asks for the data of a page; a component does not"; building-ripe-routing/address-to-state.md → "The entry that asks for the data of a page tests each address that needs the data"
**Severity:** H
**Heuristics:**
```
rg -nU 'useEffect\([^)]+\)\s*=>\s*\{[^}]*dispatch\([^)]*[Ff]etch' src/components src/hooks
```
**False positives:**
- `src/hooks/useLocationBridge.ts` — the shipped bridge. Its effect dispatches `setLocation` and asks for nothing.
**Fix template:** Move the request into an entry of `setLocation` in the listener of the branch that owns the data. Copy `HYDRATION FROM THE ADDRESS` of `building-ripe-store/examples/store/devices/devices.listener.ts`. The component reads the state.

---

## ROUTING-M-URL-DERIVED-STATE — Reading the URL at component render time instead of state

**Rule source:** building-ripe-routing/address-to-state.md → "A listener stores what the address names"; building-ripe-routing/setup.md → "One hook gives the location to the store"; building-ripe-routing/navigation.md → "A listener replaces an address that the store does not agree with"
**Severity:** M
**Heuristics:**
```
rg -n 'matchPath\(' src/components
rg -n 'useLocation\(\)' src/components src/hooks | rg -v 'useLocationBridge\.ts'   # the shipped hook is the bridge
rg -n '<Navigate\b' src/components
rg -n 'useParams\(' src/components
```
The third search finds a component that corrects the address. A `<Navigate>` whose target the component computes from the state is a finding: a listener replaces the address.
The fourth search finds a component that reads the address. Each result is a finding: the listener stores what the address names, and the component reads the state.
**False positives:** none.
**Fix template:** Move the read of the address to an entry of `setLocation` that stores the value: copy `A SELECTION FROM THE ADDRESS` of `building-ripe-store/examples/store/devices/devices.listener.ts`. For a correction, copy `A CORRECTED ADDRESS`. The component reads the state.

---

## ROUTING-M-LISTENER-ROUTER-IMPORT — A listener reaches the router by import instead of `extra.router`

**Rule source:** building-ripe-routing/navigation.md → "A listener navigates with the router of the store"; "Nothing writes to `window.history`"; building-ripe-routing/setup.md → "The router is made one time, before the store"
**Severity:** M
**Heuristics:**
```
rg -n "from ['\"]@/router/(router|registry)['\"]" src/store
rg -n 'window\.history\.(push|replace)State' src/store
```
The first flags a listener (or anything under `src/store`) that reaches the router by import. `@/router/router` closes the store → listener → router → routes → screens → store cycle, a prod-bundle TDZ risk. `@/router/registry` (a `getRouter()` singleton) dodges the cycle but leaves a global the test harness can't hand in, and it throws when dispatched before registration. The second flags a listener that moves the address behind the router's back, so the router's own location goes stale.
**False positives:**
- A hit in a test file under `src/store/**/__tests__/` — a test builds its own router through the harness; review it under the tests checklist instead.
**Fix template:** Make the router in `main.tsx` with `createAppRouter()`, hand it to `makeStore(router)`, which passes it to `initAppListeners({ router })` → `createListenerMiddleware({ extra })`; type the effect API with `ListenerExtra`. In the listener, `await extra.router.navigate(path)` (`{ replace: true }` for a correction). Delete the import; for a registry, also delete `registry.ts` and the registration call in `router.ts`. The wiring is in `ripe-init` → `files/main.tsx`, `files/store/store.ts`, `files/store/listener.ts` and `files/store/types.ts`.

---

## ROUTING-L-CENTRAL-ORCHESTRATOR — A listener that orchestrates other listeners

**Rule source:** building-ripe-routing/address-to-state.md → "Each branch reads the address for itself"; building-ripe-store/listeners.md → "Listeners talk through actions, in any order"
**Severity:** L
**Heuristics:**
- Look for `setLocation` listeners that dispatch many actions in sequence with `await`s between them, or that re-dispatch `setLocation`-derived actions to "trigger" other listeners.
- Look for listener files that import from many branches and dispatch into many.
**False positives:**
- An entry that reads the address for its own branch and dispatches one action of that branch (the shipped `setLocation` → `deviceSelected` form). That is the rule, not an orchestrator.
**Fix template:** Each branch should own its own `setLocation` listener. Remove the orchestrator; let RTK's concurrency model fire all matching listeners in parallel.

---

## OK — Sections to verify and report compliant

- All `setLocation` listener branches have idempotency guards → "OK — N/N setLocation dispatch branches guarded"
- All components read state, not URL (the bridge is the hook `useLocationBridge`) → "OK — no URL-derived rendering"
- All hydration via listeners, not component `useEffect` → "OK — components are passive projections"
- Every listener navigates through `extra.router` → "OK — no router import under src/store"
