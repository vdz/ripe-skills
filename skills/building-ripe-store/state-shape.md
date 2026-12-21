# The Shape of the State

## When to read this

- A new branch needs its `types.ts` and its `initialState`.
- A value needs a home: a field, a selector, or a second branch.
- A dialog, a text field, a filter or a theme needs a place.
- A feature has a wait, a limit or a period.

| File | Shows |
|---|---|
| `examples/store/devices/types.ts` | A collection, two statuses, a filtered list, two declared sets, two parameters. |
| `examples/store/devices/devices.reducer.ts` | A complete `initialState`. |
| `examples/store/ui/types.ts` | The theme, one dialog with a draft, a notice with a deadline, one parameter. |
| `examples/store/clock/types.ts`, `clock.reducer.ts` | The time now, and the period of a tick as a parameter. |

## Rules

### A collection is `items` and `byId`

**Why:** a list of objects needs a search for each read by id, and an edit of one entity changes the whole list.
**Rule:** `items: string[]` holds the ids in the order of the list. `byId: Record<string, T>` holds each entity one time, by its id.
**Check:** `STORE-M-SECOND-COPY`
**Code:** `examples/store/devices/types.ts` — `DevicesState`.

### Each fact has one home; each other structure holds ids

**Why:** two copies of one entity are different after the first write that changes only one of them.
**Rule:** a second structure about the same entities holds ids, never the entities: a filtered list, a selection, the device of a dialog. A value that a second branch holds is read from that branch, not copied. The name of a list of ids is `items`, `filteredItems`, or a name of the domain; never `ids` or `filteredIds`.
**Check:** `STORE-M-SECOND-COPY`
**Code:** `examples/store/devices/types.ts` — `filteredItems`, `lastSeenById`; `examples/store/ui/types.ts` — `RenameDeviceDialog.deviceId`.

### The initial state is complete

**Why:** a field that is not there at the start makes each reader test for it, and a reader that does not test breaks on the first render.
**Rule:** the reducer file exports `initialState`, with a value for each field. "No value" is `null`. A state type has no optional field and no `undefined`. Each field of a state type has a comment that says what it holds.
**Check:** `examples/store/devices/__tests__/devices.reducer.test.ts` — "starts idle, with no devices and an empty search".
**Code:** `examples/store/devices/devices.reducer.ts` — `initialState`; `examples/store/devices/types.ts` — the comments of `DevicesState`.

### A set that the feature declares is a const map

**Why:** a string that is typed in two files has no check, and a search for one of its values finds other words.
**Rule:** a set of named values that the feature declares is a `const` map with `as const`, and a type that is derived from it, in `types.ts`: the kinds of a failure, the kinds of an event, the themes, the kinds of a notice. Code names the member, never the string. A type that shipped code declares stays as it is.
**Check:** the search for a quoted member of a set outside `types.ts` gives no result.
**Code:** `examples/store/devices/types.ts` — `RENAME_FAILURE`, `DEVICE_EVENT`; `examples/store/ui/types.ts` — `THEMES`, `NOTICES`.

### Each request has one status

**Why:** two booleans for one request have a fourth combination that means nothing.
**Rule:** a request that the screen shows has a field of the type `LoadingState`, with the values of `LOADING_STATES` from `src/store/types.ts`. The field starts as `idle`. A second kind of request in the same branch has its own field.
**Check:** `examples/store/devices/__tests__/devices.reducer.test.ts` — "fetchDevices marks the list as loading", "addDevice marks the add as in flight".
**Code:** `examples/store/devices/types.ts` — `status`, `addStatus`.

### The list that a screen shows after a filter is a field

**Why:** the list is prepared when its inputs change, so it is there when the user opens the screen.
**Rule:** the result of a filter, a sort or a search of a collection is a field of the state, `filteredItems`, with ids. The choice of the user is a second field. A listener computes the list: [listeners.md → A listener computes the list that the screen shows](listeners.md#a-listener-computes-the-list-that-the-screen-shows).
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a filtered list".
**Code:** `examples/store/devices/types.ts` — `filteredItems`, `modelFilter`.

### What a component shows is in the state

**Why:** no listener can read a value that a component holds, and no test can give it.
**Rule:** the text of a field, a chosen filter, an open dialog, the theme and a notice are fields of the state. The branch is one of three. A value about one feature is in the branch of that feature. A value about the screen that belongs to no feature is in `ui`: the theme, the dialogs, a notice. A value about the app itself is in `app`: loaded, the language.
**Check:** `COMPONENT-M-USESTATE`
**Code:** `examples/store/devices/types.ts` — `search`, `modelFilter`; `examples/store/ui/types.ts` — `UiState`.

### Each dialog has one declared entry in `ui.dialogs`

**Why:** one slot with a `kind` for each dialog has fields that mean a different thing for each kind, and no type says which.
**Rule:** `ui.dialogs.<name>` is one entry for one dialog, with its own type. The entry holds only what the dialog shows: the id of its thing, and the draft that the user types. The progress and the result of the work stay in the domain branch. The case of the close action assigns the entry of `initialState`.
**Check:** `examples/store/ui/__tests__/ui.reducer.test.ts` — "renameDialogClosed puts the dialog back to its first state".
**Code:** `examples/store/ui/types.ts` — `RenameDeviceDialog`, `UiState.dialogs`; `examples/store/ui/ui.reducer.ts` — the three cases of the dialog.

### A parameter is a field of the initial state

**Why:** a number in a listener cannot be changed for a test or for a client with no change of the code.
**Rule:** a wait, a limit or a period of a feature is a field of `initialState`, with its unit in the name: `searchWaitMs`. A listener or a selector reads it from the state. No reducer case writes it. A test gives a different value through `preloadedState`.
**Check:** `STORE-M-CASE-WRITES-PARAMS`
**Code:** `examples/store/clock/clock.reducer.ts` — `tickMs`; `examples/store/devices/devices.reducer.ts` — `searchWaitMs`, `onlineForMs`; `examples/store/ui/ui.reducer.ts` — `noticeMs`.

### The state holds facts; a selector gives what follows from them

**Why:** a stored value that follows from two facts is a third thing to change with each of them, and it is wrong when one write is not done.
**Rule:** a value that one read of the state gives, with no new array or object, is a selector and not a field: a class name from the theme, "online" from the time of the last event and the time now. The state holds the time of the last event and the time of a deadline, never a flag that some code must change when the time comes.
**Check:** `examples/store/devices/__tests__/devices.selectors.test.ts` — the group "selectIsOnline".
**Code:** `examples/store/devices/devices.selectors.ts` — `selectIsOnline`; `examples/store/ui/ui.selectors.ts` — `selectThemeClassName`; `examples/store/ui/types.ts` — `Notice.hideAt`.
