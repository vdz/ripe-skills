# The App Moves the Address

## When to read this

- A listener must go to a page: after a success, after a refusal, after a sign-out.
- The address names a place that the store does not agree with: an id that is not there, a mode that the thing does not have.
- A component must go to a page when the user taps.
- A component needs the id that the address names.

## Rules

### A listener navigates with the router of the store

**Why:** see why 4. The router of the store is there before the first listener runs, because `main.tsx` makes it first. In a test, the harness gives each listener a memory router, and the test reads where the listener went.
**Rule:** an effect moves the address with `await api.extra.router.navigate(<path>)`. No file under `src/store` imports `@/router/router`. No component gives a `navigate` function to the store. The router is a live object, not data: it is in `extra`, and the state holds only the location.
**Check:** `ROUTING-M-LISTENER-ROUTER-IMPORT`; `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a listener navigates".
**Code:** `examples/store/devices/devices.listener.ts` — `A LISTENER NAVIGATES`; `ripe-init` → `files/store/types.ts` — `ListenerExtra`.

### A listener replaces an address that the store does not agree with

**Why:** see why 5. The screen shows the place that the store holds. A component that corrects the address with `<Navigate replace>` does the same work in the wrong layer: the decision is in a render, and no test of a listener finds it.
**Rule:** one entry makes the address agree, with `await api.extra.router.navigate(<path>, { replace: true })`.
- Its trigger is the actions that make the place known: the action that the entry of `setLocation` dispatches, and the actions that bring the data. Its trigger is not `setLocation`: the entry of `setLocation` dispatches the first of those actions, so an entry on the two would navigate two times for one move.
- Its first lines compare the state with the place and return when they agree. The replace brings a new `setLocation`; the state then agrees, and the entry does nothing more.
- While the data is not there, the entry does nothing. The address stays until the data says that it is wrong.

No component renders `<Navigate>` that it computes from the state, and no hook dispatches a correction from `useLocation()`.
**Check:** `ROUTING-M-URL-DERIVED-STATE`; `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a corrected address".
**Code:** `examples/store/devices/devices.listener.ts` — `A CORRECTED ADDRESS`.

### The steps of a journey use the shipped address code

**Why:** a journey with an address for each step writes many history entries. Back, Forward, the end and a cancel must each arrive on the correct one. A replace is not sufficient for that.
**Rule:** a journey does not write its own address entries. It declares its paths, and the shipped code does the work: [building-ripe-flows → journey-address.md](../building-ripe-flows/journey-address.md).
**Check:** the `FLOWS-*` checks that `journey-address.md` names.
**Code:** `building-ripe-flows/files/store/journey/address.ts`.

### Nothing writes to `window.history`

**Why:** the router reads the address bar when it is made. It does not see a direct write to the history, so the screen and the address disagree after one.
**Rule:** each change of the address goes through the router. Code that puts an address back before the first render, such as the return from a sign-in page, calls `api.extra.router.navigate(<path>, { replace: true })` from the listener that owns that step. The path is the path below the `basename` of the router.
**Check:** `ROUTING-M-LISTENER-ROUTER-IMPORT` — the search for `window.history`; the nuance check (`history move`).
**Code:** `examples/store/devices/devices.listener.ts` — `A CORRECTED ADDRESS` has the same call.

### A component navigates when the user taps, and for no other cause

**Why:** a tap on a link is the user's choice of an address, and it holds no decision. A navigation from an effect, or to a place that the component computes, is a decision in a component.
**Rule:** a component that is not part of a journey moves the address with a `Link`, or with `useNavigate()` in the handler of the tap. The path comes from its props and the state. It does not navigate from an effect, and it does not ask for data because of a navigation. A component of a journey does not import a router hook: [building-ripe-flows → flow-components.md](../building-ripe-flows/flow-components.md).
**Check:** `ROUTING-H-COMPONENT-FETCH`; `FLOWS-H-URL-SYNC-IN-COMPONENT` for a component of a journey.
**Code:** `building-ripe-components` → `examples/components/DeviceRow/DeviceRow.tsx` — the row is a `Link` to the page of the device.

### No component calls `useParams()`

**Why:** the listener stored what the address names before the component renders. A component that reads the parameter has a second source for the same value, and the two can disagree for one render.
**Rule:** a component reads the id that the address names from the state, with a selector. No file under `src/components` calls `useParams()`.
**Check:** `ROUTING-M-URL-DERIVED-STATE` — the search for `useParams()`; `building-ripe-components` → `examples/components/DevicePage/__tests__/DevicePage.test.tsx`.
**Code:** `examples/store/devices/devices.listener.ts` — `A SELECTION FROM THE ADDRESS` stores the id; `building-ripe-components` → `examples/components/DevicePage/DevicePage.tsx` — it reads `selectSelectedDevice`, the device of the stored id.

## Next

- The address comes into the state: [address-to-state.md](address-to-state.md)
