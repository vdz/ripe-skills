---
name: building-ripe-routing
description: Sets up and modifies React Router configuration following The Ripe Method architecture. Use when creating routes, adding pages, setting up navigation, or configuring the router-to-store bridge. Covers router setup, route definitions, the setLocation bridge, preemptive hydration via listeners, and in-component navigation.
---

# Building Ripe Routing

The address is part of the design of a feature. The router gives each change of the address to the store as one action, `setLocation`. A listener reads the address and stores what it names. The screen shows the state. When the app must move the address, a listener moves it.

## How to use this skill

The skill has three kinds of content.

| Content | Where | What to do |
|---|---|---|
| A rule | The guides. Each rule has a **Why**, a **Rule**, a **Check** and a **Code** line. | Obey it. A rule changes only with a decision of the owner. |
| Shipped code | The templates of `ripe-init`: the router, the routes, the bridge hook that `App` calls, the `router` branch. | `ripe-init` writes them. Change only `src/router/routes.tsx`. |
| An example | `building-ripe-store/examples/store/devices/`, with its tests | Copy the nearest group of entries. Change only the names and the work. |

Where the guides say nothing, the choice is the builder's.

**The nuance mark.** A file can need a construct that the examples do not use: a write to `window.history`, a move in the history such as `navigate(-1)`, a cast, a lint or type suppression. Put `// NUANCED: <reason>` on the line immediately before it, and report it to the owner. The rule and the list of constructs are in [building-ripe-store → SKILL.md](../building-ripe-store/SKILL.md#how-to-use-this-skill).

## The whys

1. **A change of the address is an input, as a tap is.** An input comes into the store as an action. Then a listener can decide what it changes, and a test can send it.
2. **The state is the source of the screen. The address is a copy of a part of it.** The copy is there for links, for the history of the browser and for a refresh. A component that reads the address to decide what it shows holds a decision that no listener reads and no test gives.
3. **`setLocation` comes more often than the user moves.** It comes for a child route, for a change of the search text or of the hash, and for a navigation that a listener made. An entry that dispatches each time does its work again for the same place, on top of work that is in progress.
4. **The router is one live object.** A listener that imports it closes a cycle of imports: the routes import the screens, the screens import the store, the store imports each listener. A production bundle can then read a module before it is ready. No type check and no test finds that.
5. **Back must not go to an address that was wrong.** An address that the app corrects with a new history entry stays behind the user. Back returns to it, and the app corrects it again.

## Design the addresses first

Write the tree of addresses of a feature before its components. Each decision of the design has a place in the address or in the state.

| The decision | Where it goes |
|---|---|
| What does the user choose? | A parameter of the route: `/devices/:deviceId` |
| Which modes does the feature have? | One route for each mode: `/devices/:deviceId`, `/devices/:deviceId/capture` |
| Which filters and sorts does the user set? | The search part of the address, for each one that a link must keep |
| When does the data of the page arrive? | On the `setLocation` that names the page: [address-to-state.md](address-to-state.md) |
| What stops when the user leaves? | On the `setLocation` that names a different page: [address-to-state.md](address-to-state.md#leaving-a-page-is-read-from-the-state-and-the-new-address) |
| What can the user share or save as a link? | Only the values that are in the address |

A person who reads only the address bar must know what the user does. If the state must be read to know that, the address does not say enough.

## The files

```
src/router/router.ts              from ripe-init: createAppRouter()
src/router/routes.tsx             from ripe-init: the tree of routes. One edit for each page.
src/router/types.ts               from ripe-init: AppRouter
src/hooks/useLocationBridge.ts    from ripe-init: the bridge, which dispatches setLocation
src/components/App/App.tsx        from ripe-init: calls the bridge one time
src/store/router/                 from ripe-init: the setLocation action, and the branch that holds the location
src/store/types.ts                from ripe-init: ListenerExtra, which gives the router to each listener
src/store/<feature>/<feature>.listener.ts    the entries that read the address and move it
```

## The examples

The code of the rules is in the `devices` branch of `building-ripe-store`. Each group has its tests in `examples/store/devices/__tests__/devices.listener.test.ts`.

| Group of entries in `examples/store/devices/devices.listener.ts` | Shows |
|---|---|
| `HYDRATION FROM THE ADDRESS` | The data of a page arrives when the address names the page. |
| `A SELECTION FROM THE ADDRESS` | The address names a device, and the state holds its id. The same address again dispatches nothing. |
| `A CORRECTED ADDRESS` | The address names a device that the list does not have. The listener replaces the address. |
| `A LISTENER NAVIGATES` | After a success, the listener moves the address with the router of the store. |
| `A LIVE FEED` | Something opens when the user arrives on a page, and closes when the user leaves. |

The steps of a journey have their own shipped address code: [building-ripe-flows → journey-address.md](../building-ripe-flows/journey-address.md).

## What to read

| The task | Guide |
|---|---|
| Make the router; add a page; know what the bridge and the `router` branch do | [setup.md](setup.md) |
| Get the data of a page; store what the address names; stop something when the user leaves | [address-to-state.md](address-to-state.md) |
| Move the address from a listener; correct an address; navigate from a component | [navigation.md](navigation.md) |

## The other Ripe skills

- `ripe-init` — writes the router, the routes, the bridge and the `router` branch.
- `building-ripe-store` — the listener entries. The rule for the data of a page is there: [listeners.md](../building-ripe-store/listeners.md#a-listener-asks-for-the-data-of-a-page-a-component-does-not).
- `building-ripe-flows` — the address of each step of a journey.
- `building-ripe-components` — a component reads the state and dispatches an action.
- `building-ripe-tests` — `makeTestHarness` gives each listener a memory router, and a test reads where the listener went.
- `ripe-audit` — `checklists/routing.md` holds the `ROUTING-*` checks that the **Check** lines name.

## Proven on

React 18 and 19, React Router 6 and 7 (`react-router-dom`), Redux Toolkit 2, React Redux 9. Each example is type-checked, linted and tested in the proof app of this package.
