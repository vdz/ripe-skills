# Actions and Payloads

## When to read this

- A branch needs a new action.
- An action needs a name.
- A payload needs its fields.

| File | What it shows |
|---|---|
| `examples/store/devices/devices.actions.ts` | A request with its answer and its failure, a request that the listener can refuse, facts. |
| `examples/store/devices/types.ts` | The payload interfaces of the branch. |
| `examples/store/ui/ui.actions.ts` | The actions of a dialog, a theme and a notice. |
| `examples/store/clock/clock.actions.ts` | One fact. |

## Rules

### An action is one `createAction` line

**Why:** the type string is what the log of the actions shows. A string that is different from the name in the code cannot be found with a search.
**Rule:** each action is `export const <name> = createAction<<Name>Payload>('<feature>/<name>')` in `src/store/<feature>/<feature>.actions.ts`. The string after the slash is the name of the constant. The feature is the branch that owns the action, not the place that dispatches it.
**Check:** `examples/store/devices/devices.actions.ts` — each line has the same name on its two sides.
**Code:** `examples/store/devices/devices.actions.ts`.

### A payload is a named interface, never a primitive

**Why:** `renameDevice('d1', 'Scanner')` does not say what the strings are, and a second field later changes each call.
**Rule:** an action that carries data has an interface `<ActionName>Payload` in the `types.ts` of the branch, with a named field for each value. This is true for one value also. An action that carries no data has no payload type.
**Check:** `STORE-H-BARE-PRIMITIVE-PAYLOAD`
**Code:** `examples/store/devices/types.ts` — `SearchChangedPayload`, one field; `examples/store/devices/devices.actions.ts` — `fetchDevices`, no payload.

### The name of an action says what occurred or what is asked

**Why:** a name such as `setDevices` says what a reducer does. A reader of the log then cannot tell why the state changed.
**Rule:** an action name has one of four forms.

| Form | Name | Example |
|---|---|---|
| A request with its answer | `<verb><Thing>`, `<verb><Thing>Success`, `<verb><Thing>Failure` | `fetchDevices`, `fetchDevicesSuccess`, `fetchDevicesFailure` |
| A request that the listener can refuse | `<verb><Thing>Requested`, with no reducer case | `addDeviceRequested`, `renameDialogRequested` |
| A fact | `<thing><PastVerb>` | `searchChanged`, `deviceSeen`, `clockTicked`, `themeChanged` |
| An action of local persistence | `<thing><Verb>` | `stateRestore`, `uiInit`, `devicesInit` |

**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a second request".
**Code:** `examples/store/devices/devices.actions.ts`; `examples/store/ui/ui.actions.ts`.

### A payload has no boolean that chooses between two events

**Why:** `setDialog({ show: false })` hides two events in one name, and each reader must look at the payload to know which one occurred.
**Rule:** two events are two actions with no flag: `renameDialogOpened` and `renameDialogClosed`, `noticeShown` and `noticeHidden`. No payload is a part of the state type (`patch: Partial<State>`). The two actions of the restore are the one exception: `stateRestore` carries the saved state, and `<branch>Init` carries the whole state of its branch, with the state type as its payload type. See [local-persistence.md](local-persistence.md).
**Check:** `STORE-M-BOOLEAN-PAYLOAD`, `STORE-M-PATCH-STATE-MACHINE`
**Code:** `examples/store/ui/ui.actions.ts`.

### A payload from a component holds an id, not the thing

**Why:** a component that passes a whole entity must first read the entity, and the entity in the payload can be older than the one in the state.
**Rule:** a component dispatches the id of the thing and the values that the user gave. The listener reads the rest from the state.
**Check:** `STORE-M-FAT-DISPATCH`
**Code:** `examples/store/ui/types.ts` — `RenameDialogRequestedPayload`; `examples/store/devices/types.ts` — `RenameDevicePayload`.

### A payload for a reducer case holds each value that the case stores

**Why:** a reducer case sees only its own branch and its payload. A case that computes a value is a decision in the reducer.
**Rule:** the listener, or the `api/` function, makes the values in the shape of the state. The case assigns them. A value from a different branch comes in the payload.
**Check:** `STORE-H-REDUCER-DECISION`; `examples/store/devices/__tests__/devices.reducer.test.ts` — "addDeviceSuccess stores the device and the list of ids of the payload".
**Code:** `examples/store/devices/types.ts` — `FetchDevicesSuccessPayload`, `AddDeviceSuccessPayload`, `DeviceRemovedPayload`; `examples/store/ui/types.ts` — `RenameDialogOpenedPayload`, whose `draft` is the name from the `devices` branch.

### A failure payload has a `reason` only when the screen shows more than one kind of failure

**Why:** a `reason` that has one possible value is a field that no reader uses.
**Rule:** a failure action with one kind of failure has no payload. A failure action with more than one kind has a `reason` whose values are a const map of the branch.
**Check:** `examples/store/devices/__tests__/devices.reducer.test.ts` — "renameDeviceFailure puts the kept device back and stores the reason".
**Code:** `examples/store/devices/devices.actions.ts` — `fetchDevicesFailure`; `examples/store/devices/types.ts` — `RENAME_FAILURE`, `RenameDeviceFailurePayload`.
