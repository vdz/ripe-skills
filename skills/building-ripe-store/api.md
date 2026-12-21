# The `api/` Functions

## When to read this

- A branch must call a server, the browser, or a device.
- A server answer must go into the state.
- A function must tell the listener that a call failed.
- An object must stay open between calls: a feed, a socket, a stream.
- A value comes from the environment of the build.

Each call is one file in `src/store/<feature>/api/`. Copy the file that is nearest to the call; change the names, the address and the shapes.

| File | The call |
|---|---|
| `examples/store/devices/api/fetchDevices.ts` | A read from the server. It throws when the call fails. The answer comes back in the shape of the state. |
| `examples/store/devices/api/addDevice.ts` | A write to the server. It throws when the call fails. |
| `examples/store/devices/api/renameDevice.ts` | A write that the server can refuse with a specific answer. That answer comes back as a result. |
| `examples/store/devices/api/deviceEntity.ts` | The shape that the server sends, its guard and its formatter. |
| `examples/store/devices/api/watchDevices.ts`, `unwatchDevices.ts` | A live feed, opened and closed. |
| `files-local-persistence/lib/modules/persistence/persistence.ts` | The storage of the browser. Only the persistence module uses it: [local-persistence.md](local-persistence.md). |
| `examples/lib/modules/deviceFeed/deviceFeed.ts` | A service module: the object that stays open. |

## Rules

### Each call to the world outside the app is a function in `api/`

**Why:** a call from a component, a reducer or a listener has no fake for a test and no single place to change when the server changes.
**Rule:** `fetch`, `localStorage`, `sessionStorage`, `navigator`, `EventSource`, `WebSocket`, a client of a service and a function of `src/lib/modules/` are used only in `src/store/<feature>/api/`, `src/shared/api/` and `src/lib/modules/`. Each function has its own file, and the name of the file is the name of the function. Only the listener of the branch calls it. The storage of the browser has one more limit: only the shipped persistence module, `src/lib/modules/persistence/`, uses it.
**Check:** `STORE-H-IO-OUTSIDE-API`, `STORE-H-STORAGE-OUTSIDE-PERSISTENCE`
**Code:** `examples/store/devices/api/`.

### An api function throws when the call fails

**Why:** a failure that comes back as a value can be ignored, and no tool says so. A throw arrives in the one `try` of the listener, where each failure gets the same report.
**Rule:** the function throws when there is no answer, when the status is a failure, and when the answer does not have the shape of the contract. A call to the browser that fails throws by itself, and the function lets it through. The function has no `try`, and it reports nothing. The comment above the function says when it throws.
**Check:** `examples/store/devices/api/__tests__/fetchDevices.test.ts` — "throws when the server answers with a failure status", "throws when the answer is not a list of devices", "throws when there is no answer".
**Code:** `examples/store/devices/api/fetchDevices.ts`, `api/addDevice.ts`.

### An answer that the contract names comes back as a result

**Why:** an answer such as "another device has this name" is not a failure of the call. The feature plans for it and shows it to the user.
**Rule:** when the contract of the server has a specific answer that is not a success, the function returns `{ ok: false, reason }` for it, and `{ ok: true, … }` for a success. `reason` is a member of a const map in `types.ts`. Each other failure throws. An empty answer is also an answer: a read that finds nothing returns null.
**Check:** `examples/store/devices/api/__tests__/renameDevice.test.ts` — "returns a result, and does not throw, when another device has the name".
**Code:** `examples/store/devices/api/renameDevice.ts`.

### The app has its own types; `api/` translates

**Why:** when the server renames a field, a state that holds the shape of the server changes each reducer, selector and component. With a formatter, one function changes.
**Rule:** the shape that the server sends, `<Thing>Entity`, is declared in `api/` and used only in `api/`. An answer starts as `unknown`. A type guard tests it, and a `format<Thing>` function gives the type of the app from `types.ts`. One entity has one guard and one formatter, which the functions of the folder share. A function whose answer goes to the reducer returns it in the shape of the state, so the reducer only assigns. A value from storage goes through a guard also.
**Check:** `STORE-M-CLIENT-TYPES-AS-STATE`, `STORE-M-API-DUPLICATE`, `STORE-H-CAST`; `examples/store/devices/api/__tests__/fetchDevices.test.ts` — "returns the devices in the shape of the state, in the terms of the app".
**Code:** `examples/store/devices/api/deviceEntity.ts`; `examples/store/devices/api/fetchDevices.ts` — `formatDevices`; `files-local-persistence/lib/modules/persistence/persistence.ts` — `isSavedSnapshot`.

### An object that stays open is a service module

**Why:** the state holds data. A connection is not data: it cannot be stored, and a listener file with a module variable has state that no reducer shows.
**Rule:** an object that stays open between calls is in `src/lib/modules/<module>/`. The module holds it in a module variable. Each function of the module is safe to call again: a second open uses the open object, and a close of a closed object does nothing. The module knows nothing of the store and of the types of the app. An `api/` function of the branch calls the module and translates. The shipped persistence module is the one exception: the boot file gives it the store, and no `api/` function calls it. See [local-persistence.md → The persistence module saves the whole state](local-persistence.md#the-persistence-module-saves-the-whole-state).
**Check:** `examples/lib/modules/deviceFeed/__tests__/deviceFeed.test.ts` — "uses the open feed when it is opened again", "closes the feed, and a later open makes a new one".
**Code:** `examples/lib/modules/deviceFeed/deviceFeed.ts`; `examples/store/devices/api/watchDevices.ts`, `api/unwatchDevices.ts`.

### A function that is called back later gets two callbacks

**Why:** an event arrives after the function returned, so a throw has no `try` to arrive in.
**Rule:** an `api/` function that opens a feed takes `onEvent` and `onError`. It calls `onEvent` with each event in the terms of the app. It calls `onError` with an `Error` for a message that is not an event.
**Check:** `examples/store/devices/api/__tests__/watchDevices.test.ts` — "gives each event in the terms of the app", "gives an error for a message that is not an event".
**Code:** `examples/store/devices/api/watchDevices.ts`.

### An api function that more than one branch calls is in `src/shared/api/`

**Why:** two copies of one call change apart.
**Rule:** one operation has one `api/` function. When a second branch needs it, the file moves to `src/shared/api/`, and the two listeners import it from there. The monitoring functions are there from the start.
**Check:** `STORE-M-API-DUPLICATE`
**Code:** `ripe-init` → `files/shared/api/monitoring.ts`.

### Only `config.ts` reads the environment

**Why:** a value of the build that is read in many files cannot be found, and cannot be given to a test in one place.
**Rule:** `import.meta.env` is read only in `src/config.ts`, which exports plain constants. An `api/` function imports the constant. A parameter of a feature, such as a wait or a limit, is not in `config.ts`: it is a field of the initial state of its branch.
**Check:** `STORE-M-ENV-OUTSIDE-CONFIG`
**Code:** `ripe-init` → `files/config.ts`; [state-shape.md → A parameter is a field of the initial state](state-shape.md#a-parameter-is-a-field-of-the-initial-state).
