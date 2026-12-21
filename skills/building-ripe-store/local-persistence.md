# Local Persistence

## When to read this

- The state of the app must stay after a reload, or after the tab closes.
- A branch must get its saved state back.
- A person asks why the app shows data of an earlier visit.

Local persistence is one feature of the whole app. It is on or it is off.

- **Off.** The app has no code of this guide. A reload starts each branch from its `initialState`.
- **On.** One module, the persistence module, holds the store and saves the whole state in the storage of the browser. At the start, each branch gets its saved state back through an action.

The code of the feature is shipped in `files-local-persistence/`, not in `files/`. Copy it only when the feature is on.

| Shipped file | Job |
|---|---|
| `files-local-persistence/lib/modules/persistence/persistence.ts` | The persistence module: the read at the start, and each save. |
| `files-local-persistence/lib/modules/persistence/types.ts` | The saved shape, the key, the build id, the options of the module. |
| `files-local-persistence/lib/modules/persistence/index.ts` | The functions that the boot file imports. |
| `files-local-persistence/store/snapshot/snapshot.actions.ts` | `stateRestore`. |
| `files-local-persistence/store/snapshot/types.ts` | The payload of `stateRestore`. |

## Before the feature goes on

The owner of the app decides. Tell the owner these three facts.

- The whole state is in `localStorage` as plain text, and it stays there after the tab closes. A token or personal data in the state stays on the device.
- A state that is larger than the limit of the browser (approximately 5 MB) is not saved. The module reports the failure at each save, and the app goes on.
- The module saves when the page goes out of view, and at a period when the boot file gives it one. After a crash of the browser, the changes since the last save are gone.

## To turn the feature on

1. Copy `files-local-persistence/` of this skill into `src/`, with the same relative paths. In an app with the flow engine, copy `files-local-persistence/` of `building-ripe-flows` also.
2. In `vite.config.ts`, add the build id: `define: { __BUILD_ID__: JSON.stringify(new Date().toISOString()) }`.
3. In an app with the flow engine, register `listener` of `flows.listener.ts` in `src/store/listener.ts`, before the address listeners.
4. In `src/main.tsx`, add two lines after `makeStore(router)` and before `store.dispatch(appStarted())`: `store.dispatch(stateRestore(readSnapshot()));` and `connectPersistence(store);`. Import `stateRestore` from `@/store/snapshot/snapshot.actions`, and the two functions from `@/lib/modules/persistence`.
5. Give each branch that must come back its restore: one action, one reducer case and one listener entry. See the rule "A branch restores its own state".

## Rules

### Local persistence is on or off for the whole app

**Why:** some apps want a reload to start the app again. Code of a feature that is off is code that nobody runs and each reader must read.
**Rule:** an app with the feature off has no `src/lib/modules/persistence/` folder, no `src/store/snapshot/` folder, no line of the feature in `main.tsx`, no entry on `stateRestore` and no `<branch>Init` action. An example that is copied into such an app loses its `LOCAL PERSISTENCE` group, its `<branch>Init` action and the reducer case of that action. The app does not save a part of the state: it saves all of it or nothing.
**Check:** with the feature off, `rg -n "modules/persistence|store/snapshot" src` finds nothing.
**Code:** `files-local-persistence/`.

### The boot file turns the feature on with two lines

**Why:** the saved state must be in the store before the first render and before the first action of the app, so no screen shows a default and then the saved value. Two lines in the boot file show each reader that the feature is on.
**Rule:** `src/main.tsx` has `store.dispatch(stateRestore(readSnapshot()));` and then `connectPersistence(store);`, immediately after `makeStore(router)` and before `store.dispatch(appStarted())`. No other file dispatches `stateRestore`, and no other file imports the persistence module. The app does not give a saved state to `configureStore` as `preloadedState`.
**Check:** `rg -n "stateRestore\(|connectPersistence\(" src --glob '!src/lib/modules/persistence/**' --glob '!**/__tests__/**'` finds two lines, in `src/main.tsx`.
**Code:** `ripe-init` → `files/main.tsx` is the boot file with the feature off. The two lines and their two imports are those of [To turn the feature on](#to-turn-the-feature-on).

### A branch restores its own state

**Why:** only the branch knows which of its fields can come back and which must start new. The restore is an action, so it shows in the list of actions as each other change does.
**Rule:** the listener of the branch has one entry on `stateRestore`. The entry reads `action.payload.state.<branch>`. When nothing is saved for the branch, it returns, with a comment line `// expected: <reason>`. If not, it dispatches `<branch>Init` with the whole state of the branch: `{ ...saved }`, and a new value for each field that must not come back. The reducer case of `<branch>Init` returns the payload. A branch with no such entry starts from its `initialState` after each reload.
**Check:** `examples/store/ui/__tests__/ui.listener.test.ts` — the group "local persistence"; `examples/store/ui/__tests__/ui.reducer.test.ts` — "uiInit puts the state of the payload in the place of the state".
**Code:** `examples/store/ui/ui.listener.ts` — `LOCAL PERSISTENCE`; `examples/store/ui/ui.actions.ts` — `uiInit`; `examples/store/ui/ui.reducer.ts` — the case of `uiInit`.

### No request of an earlier visit comes back

**Why:** a saved status of `loading` belongs to a call that stopped when the page went away. With that status, the spinner does not stop and the listener refuses the next request.
**Rule:** the restore entry gives `LOADING_STATES.idle` to each status field of the branch. A flag in the data of a step of a journey comes back as it was saved: the entry effect of that step writes it again on arrival. See [building-ripe-flows → the-brain-listener.md](../building-ripe-flows/the-brain-listener.md#a-second-tap-does-nothing-while-the-work-is-in-flight).
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "the saved state of the branch comes back, and no request of the earlier visit comes back with it".
**Code:** `examples/store/devices/devices.listener.ts` — `LOCAL PERSISTENCE`.

### The server replaces the restored data

**Why:** the saved state is a copy. The server is the origin of its data. When the server does not answer, the copy is the best data that the app has.
**Rule:** restored data has no code of its own. The page asks the server as it does on each arrival. The success case replaces the restored data. The failure case changes only the status, so the restored data stays on the screen.
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "the list page asks the server after a restore, and the answer goes in the place of the restored list", "with no answer from the server, the restored list stays on the screen".
**Code:** `examples/store/devices/devices.listener.ts` — `HYDRATION FROM THE ADDRESS`; `examples/store/devices/devices.reducer.ts` — the case of `fetchDevicesFailure`.

### The persistence module saves the whole state

**Why:** one save for all branches has no list of fields that a person must keep correct. A module that holds the store reads the state at the time of the save, so a save needs no action and no listener. The moment when the page goes out of view is the last moment that the browser gives before a reload, a closed tab or a different app. A period makes the loss after a crash of the browser smaller.
**Rule:** the persistence module is the one code that saves, and the one module that holds the store. The boot file connects it one time: `connectPersistence(store)`. The module reads the state and dispatches nothing. It saves each time the page goes out of view. With a period, it saves at that period also: `connectPersistence(store, { saveEveryMs: 30_000 })`. The period is an argument of that one call, not a field of the state: the module is not a branch. The app has no action for a save, and no listener, reducer or component writes a snapshot.
**Check:** `STORE-H-SHIPPED-EDITED`, `STORE-H-STORAGE-OUTSIDE-PERSISTENCE`
**Code:** `files-local-persistence/lib/modules/persistence/persistence.ts` — `connectPersistence`, `save`.

### Only the persistence module uses the storage of the browser

**Why:** a value that a branch saves under its own key is a second copy of a fact that the snapshot holds. It comes back on a different path, and the two copies can be different.
**Rule:** `localStorage`, `sessionStorage` and `indexedDB` are used only in `src/lib/modules/persistence/`. An app with the feature off does not use them.
**Check:** `STORE-H-STORAGE-OUTSIDE-PERSISTENCE`
**Code:** `files-local-persistence/lib/modules/persistence/persistence.ts`.

### The persistence module does not throw

**Why:** the boot file calls `readSnapshot`, and the browser calls the save. No listener is round those calls, so a throw has no `try` to arrive in. A bad snapshot or a full storage must not stop the app.
**Rule:** `readSnapshot` and the save of the module each have a `try`. The `catch` of `readSnapshot` puts `failure: thrownFailure(...)` in its answer: the boot file dispatches the answer as `stateRestore`, so the monitoring branch sees the failure after the store exists. The `catch` of the save dispatches `stateSaveFailure`. `readSnapshot` gives `{ state: {}, savedAt: null }` when nothing is saved, when the saved value is not a snapshot, when a different build saved it, and when the read fails. A save that fails changes nothing. This form is for this module only. An `api/` function throws: see [api.md → An api function throws when the call fails](api.md#an-api-function-throws-when-the-call-fails).
**Check:** `STORE-H-SHIPPED-EDITED`
**Code:** `files-local-persistence/lib/modules/persistence/persistence.ts` — `readSnapshot`, `save`.

### A snapshot of a different build is dropped

**Why:** the shape of the state changes between builds. An old shape in the new reducers gives a failure that is far from its cause.
**Rule:** Vite gives the constant `__BUILD_ID__` to the code, with a new value for each build. The module writes it with the state at each save, and `readSnapshot` drops a snapshot with a different value. The app has no code that changes an old snapshot into the new shape. Each start of the dev server is a new build.
**Check:** `rg -n "__BUILD_ID__" vite.config.ts` finds the `define` line.
**Code:** `files-local-persistence/lib/modules/persistence/types.ts`; `ripe-init` → `files-root/vite.config.ts`, with the `define` line of [To turn the feature on](#to-turn-the-feature-on).

### The time of the save comes with the restore

**Why:** a branch can hold data that is correct only for a time.
**Rule:** the payload of `stateRestore` has `savedAt`, the time of the save in milliseconds, or `null` when nothing is saved. A restore entry can read it. The shipped code does not drop a snapshot because of its age.
**Check:** `STORE-H-SHIPPED-EDITED`
**Code:** `files-local-persistence/store/snapshot/types.ts` — `StateRestorePayload`.
