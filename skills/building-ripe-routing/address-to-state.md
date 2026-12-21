# The Address Comes Into the State

## When to read this

- A page needs its data when the user arrives.
- The address names something that the screen shows: an id, a mode.
- Something must stop, or the state must be put away, when the user leaves a page.
- The state is set again when the user arrives at the same address a second time.

Each rule here is about an entry of a listener with the trigger `setLocation`. Copy the nearest group of `building-ripe-store/examples/store/devices/devices.listener.ts`; change the names and the work.

## Rules

### A listener stores what the address names

**Why:** see why 2. A value that a component computes from the address at render is in no state. No listener can read it, and no test can give it.
**Rule:** for each value that the address names, one entry with the trigger `setLocation` reads the pathname with `matchPath` and dispatches an action of its branch. The reducer stores the value. A component reads it with a selector. No component calls `matchPath`, and no component other than `App` calls `useLocation()`.
**Check:** `ROUTING-M-URL-DERIVED-STATE`; `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a selection from the address".
**Code:** `examples/store/devices/devices.listener.ts` — `A SELECTION FROM THE ADDRESS`; `devices.selectors.ts` — `selectSelectedDeviceId`.

### An entry of `setLocation` dispatches only when the state says something different

**Why:** see why 3. A dispatch with no test of the state runs again for the same place. It sets a draft to empty, starts an upload again, or selects again the thing that is selected.
**Rule:** the effect compares the value that the address names with the value in the state. When they agree, the effect returns. Each `dispatch` of the effect comes after that comparison, with no exception: no dispatch is "safe to repeat". A call of an `api/` function that is safe to repeat is not a dispatch, and it needs no comparison.
**Check:** `ROUTING-H-IDEM`; `examples/store/devices/__tests__/devices.listener.test.ts` — "the same address again dispatches nothing".
**Code:** `examples/store/devices/devices.listener.ts` — the line `if (id === selectSelectedDeviceId(api.getState())) return;` in `A SELECTION FROM THE ADDRESS`; the test of the status in `HYDRATION FROM THE ADDRESS`.

### The entry that asks for the data of a page tests each address that needs the data

**Why:** a user opens a link to the page of one device with no visit to the list. An entry that tests only the address of the list leaves that page with no data.
**Rule:** the rule for the data of a page is in [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#a-listener-asks-for-the-data-of-a-page-a-component-does-not). The entry tests the address of each page that shows the data. The guard of the entry is a read of the state: the example asks only while the status is idle.
**Check:** `ROUTING-H-COMPONENT-FETCH`; `examples/store/devices/__tests__/devices.listener.test.ts` — "the page of one device asks for the list also: a link to it works with no visit to the list".
**Code:** `examples/store/devices/devices.listener.ts` — `HYDRATION FROM THE ADDRESS`.

### Leaving a page is read from the state and the new address

**Why:** no action says that the user left a page. `setLocation` gives only the new place, and it comes again for each place after that.
**Rule:** the entry that puts something away tests two things: the state says that the user was on the page, and the new address is not the page. Then it dispatches the action one time. The state after that action is the guard for the next `setLocation`. A call of an `api/` function that is safe to repeat, such as the function that closes a feed, needs no test of the state.
**Check:** `ROUTING-H-IDEM`; `examples/store/devices/__tests__/devices.listener.test.ts` — "an address that names no device clears the id one time", "the feed closes when the user leaves the list page".
**Code:** `examples/store/devices/devices.listener.ts` — `deviceSelectionCleared` in `A SELECTION FROM THE ADDRESS`; `unwatchDevices` in `A LIVE FEED`.

### Each branch reads the address for itself

**Why:** one listener that reads the address for all the features knows each feature. It changes with each of them, and its order becomes a rule that nobody wrote.
**Rule:** a branch that needs the address has its own entry of `setLocation`. Many entries run for one `setLocation`, in any order: [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#listeners-talk-through-actions-in-any-order). No entry dispatches an action only to start the entry of a different branch.
**Check:** `ROUTING-L-CENTRAL-ORCHESTRATOR`
**Code:** `examples/store/devices/devices.listener.ts` — three entries have the trigger `setLocation`: `HYDRATION FROM THE ADDRESS`, `A SELECTION FROM THE ADDRESS`, `A LIVE FEED`. Two listeners of `ripe-init` have their own: `files/store/monitoring/monitoring.listener.ts` and `files/store/app/app.listener.ts`.

## Next

- The app moves the address: [navigation.md](navigation.md)
