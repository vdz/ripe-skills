# Listeners and Reducer Cases

## When to read this

- A branch needs its listener file.
- An action must start a call, and the call can fail.
- A request must be refused in some states.
- A branch must get its saved state back after a reload.
- The server sends events, or the screen shows a value that changes with time.
- A reducer case needs an `if`.

A listener file is one array of entries, `src/store/<feature>/<feature>.listener.ts`. Each entry has one trigger and one effect. In the examples, a comment line names each group of entries. Copy the group that is nearest to the work; change the names and the work.

| Group | File | The work |
|---|---|---|
| `HYDRATION FROM THE ADDRESS` | `examples/store/devices/devices.listener.ts` | The page asks for its data when the user arrives. |
| `TYPED TEXT` | `examples/store/devices/devices.listener.ts` | Only the last text goes to the server. |
| `A LIST FROM THE SERVER` | `examples/store/devices/devices.listener.ts` | A request, its answer and its failure. |
| `AN OPTIMISTIC EDIT` | `examples/store/devices/devices.listener.ts` | The screen shows the new value at once. A failure puts the old value back. |
| `A FILTERED LIST` | `examples/store/devices/devices.listener.ts` | The listener computes the list that the screen shows. |
| `A SECOND REQUEST` | `examples/store/devices/devices.listener.ts` | A second tap sends no second call. |
| `A LIVE FEED` | `examples/store/devices/devices.listener.ts` | Each event of the server comes into the store as an action. |
| `LOCAL PERSISTENCE` | `examples/store/ui/ui.listener.ts`, `examples/store/devices/devices.listener.ts` | The saved state of the branch comes back. Only in an app with local persistence on: [local-persistence.md](local-persistence.md). |
| `A DIALOG` | `examples/store/ui/ui.listener.ts` | The tap opens a dialog with a draft. Save sends the work to the domain branch. |
| `CLEAN-UP` | `examples/store/ui/ui.listener.ts` | A branch puts away its state about a thing that went away. |
| `A DEADLINE` | `examples/store/ui/ui.listener.ts` | Work that must occur at a set time. |
| the one entry | `examples/store/clock/clock.listener.ts` | The clock of the app. |

The shipped helpers are `keepBefore` in `files/store/optimistic.ts`, and `latestRun` and `eachTick` in `files/store/waits.ts`.

## Rules

### A listener file is one array of entries

**Why:** the test harness registers the same array that the app registers. An effect that is started in a different way runs in the app and not in the test.
**Rule:** `<feature>.listener.ts` exports `listener: Listener[]`. Each entry has one trigger, `actionCreator` or `matcher` with `isAnyOf`, and one `effect`. An effect that reads the payload starts with `if (!<action>.match(action)) return;`. The array is added to `src/store/listener.ts`.
**Check:** `STORE-H-CAST` (a payload that is read with a cast).
**Code:** `examples/store/devices/devices.listener.ts` — each entry.

### A reducer case has no business logic

**Why:** a decision in a reducer does not show in the list of actions. The action says one thing and the state holds a different thing.
**Rule:** a case writes values of its payload to the state, and it keeps the storage correct. An `if` in a case can ask three things: is a value there (the entity that the case writes to, a field of the payload), is an id in a list or a record, and is a list longer than its declared maximum. With these, a case does not add an id two times, it deletes each record of an entity that goes, and it keeps a collection inside its maximum. That is storage logic. A collection with a maximum has the maximum as a field of the initial state, and the case that adds to the collection removes the oldest ids above the maximum, each with its record. A case has no business logic: it does not compare a status, a phase, a time, a text or a value of the data, and it does not filter, sort or search. A listener does that work, and the case assigns the result to a field that the state declares for it.
**Check:** `STORE-H-REDUCER-DECISION`, `STORE-H-API-IN-REDUCER`
**Code:** `examples/store/devices/devices.reducer.ts` — each case. `addDeviceSuccess` and `deviceRemoved` assign the `items` that the listener made. `deviceEventAccepted` keeps the log of the feed inside `eventsMax`.

### An entry in front decides whether a request goes

**Why:** a second tap while the work is in flight sends the call a second time. A reducer that ignores the second action hides the decision.
**Rule:** an action that can be refused has the name `<verb><Thing>Requested`, or `<thing>Requested` and `<thing>Confirmed` for a dialog. No reducer has a case for it. One entry reads the state. If the request must not go, the entry has a comment line `// expected: <reason>` and returns. If the request goes, the entry dispatches the action that starts the work.
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "a second tap while the first add is in flight sends no second call"; `examples/store/ui/__tests__/ui.listener.test.ts` — "Save with no name sends nothing, and the dialog stays open".
**Code:** `examples/store/devices/devices.listener.ts` — the two entries under `A SECOND REQUEST`; `examples/store/ui/ui.listener.ts` — the two entries under `A DIALOG`.

### A request is three actions and one `try`

**Why:** a wait that no action ends is a spinner that does not stop.
**Rule:** a call has three actions: `<verb><Thing>`, `<verb><Thing>Success`, `<verb><Thing>Failure`. The reducer case of the first action stores `LOADING_STATES.loading`. The effect of the first action has one `try` round the call. After the call it dispatches the success action, with the answer in the shape of the state. The `catch` dispatches the failure action. An effect has no second `try` and no `.catch(`.
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "a call that throws dispatches its failure, and the list is marked as failed", "an add that throws dispatches its failure, and the next request can go".
**Code:** `examples/store/devices/devices.listener.ts` — `A LIST FROM THE SERVER`; `examples/store/devices/devices.reducer.ts` — the three cases of `fetchDevices`.

### Each `catch` dispatches a failure action

**Why:** a failure that no action carries is a defect that the engineer does not know. A call site that reports itself holds the policy of the reports, and a change of that policy then touches each feature.
**Rule:** each `catch` in a listener dispatches the failure action of its request with `failure: thrownFailure('<feature>/<function>', error)`, from `@/store/failure`. `<function>` is the name of the `api/` function. The payload of a failure action extends `FailurePayload`. A failure action that changes no state has no reducer case, and the listener still dispatches it. Only the files of `src/store/monitoring/` and `src/store/listener.ts` import `@/shared/api/monitoring`.
**Check:** `STORE-M-FAILURE-LOST`
**Code:** `examples/store/devices/devices.listener.ts` — the `catch` blocks; `ripe-init` → `files/store/failure.ts`.

### The monitoring branch decides which failure is reported

**Why:** the same reason can be a plan at one call site and a defect at a different call site. One place that decides keeps the call sites simple, and a new branch is reported on the day it lands.
**Rule:** `src/store/monitoring/monitoring.failures.listener.ts` matches each failure action by its payload, with `isFailureAction`. It reports a failure, and it does not report a reason that `expected.ts` lists for its call site. A throw that no `catch` holds goes to `onError` of the listener middleware, which reports it with its stack. To stop the report of an outcome that the app plans for, add its reason to `expected.ts`. The operator turns the reports of handled failures on: `ripe-init` → [files.md](../ripe-init/files.md#reports-of-handled-failures).
**Check:** `ripe-init` → `files-handled-failures/store/monitoring/__tests__/monitoring.failures.listener.test.ts`.
**Code:** `ripe-init` → `files-handled-failures/store/monitoring/monitoring.failures.listener.ts`, `files-handled-failures/store/monitoring/expected.ts`; `ripe-init` → `files/store/listener.ts` — `reportUncaught`.

### A request to a server ends in its success action or its failure action

**Why:** the request action stored a wait or a new value, and only an action can end the wait or put the old value back.
**Rule:** the `try` of a server request dispatches the success action. The `catch` dispatches the failure action.
**Check:** `STORE-M-FAILURE-LOST`
**Code:** `examples/store/devices/devices.listener.ts` — `A LIST FROM THE SERVER`.

### An answer that the api function returns as a result is not an error

**Why:** a name that is taken is an answer that the feature plans for. It is not an exception, so the `api/` function does not throw for it.
**Rule:** when an `api/` function returns `{ ok: false, reason }`, the effect dispatches the failure action with `failure: { kind: FAILURE_KINDS.failure, where: '<feature>/<function>', reason }`. The call site does not decide if the answer is a defect: `expected.ts` of the monitoring branch does. A failure that the feature does not plan for is not a result: the `api/` function throws. The payload type has a reason type, `FailurePayload<R>`, only when the feature has more than one kind of failure.
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "a name that is taken is an answer: the old device comes back, and the failure carries the reason of the server".
**Code:** `examples/store/devices/devices.listener.ts` — `AN OPTIMISTIC EDIT`; `examples/store/devices/api/renameDevice.ts`.

### After an `await`, the effect asks the state again before it writes

**Why:** while the call is in flight, the user can change what was asked. The answer is then for a request that is gone.
**Rule:** an effect whose request is for a value of the state (a search text, a chosen filter, an id from the address) reads that value before the `await`. After the `await`, it dispatches the success action or the failure action only if the state still holds the same value. When the value changed, the `catch` dispatches `<verb><Thing>OutdatedFailure` in place of the failure action. That action has no reducer case, so the screen waits for the newer request, and the monitoring branch still sees the failure. A reducer case does not compare the value: [A reducer case has no business logic](#a-reducer-case-has-no-business-logic).
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — "an answer for text that the user changed is dropped", "a failure for text that the user changed is an outdated failure, and the list of the newer text stays".
**Code:** `examples/store/devices/devices.listener.ts` — `stillAsked` in `A LIST FROM THE SERVER`; `examples/store/devices/devices.actions.ts` — `fetchDevicesOutdatedFailure`.

### Typed text waits with `latestRun`

**Why:** each character is an action. One request for each character loads the server, and the answers arrive in any order.
**Rule:** the effect of the action of a text field that starts a request has `await latestRun(api, <the wait from the state>)` as its first line. The code after that line runs for the last action only. This is the only cancel in a branch: no other effect stops a listener that is active, and no effect calls `cancelActiveListeners` or `delay` directly.
**Check:** the nuance check (`cancelActiveListeners`, `delay`); `examples/store/devices/__tests__/devices.listener.test.ts` — "characters that come one after the other give one request, for the last text".
**Code:** `files/store/waits.ts` — `latestRun`; `examples/store/devices/devices.listener.ts` — `TYPED TEXT`.

### A listener asks for the data of a page; a component does not

**Why:** a component that asks for data on mount asks again each time it mounts, and the data starts to arrive only after the first render.
**Rule:** the entry that asks for the data of a page has the trigger `setLocation` and tests the address with `matchPath`. No component calls `api/`, and no component dispatches a request from an effect of a render. When the entry asks again is the choice of the builder for each page: the example asks one time.
**Check:** `COMPONENT-M-USEEFFECT-FETCH`, `ROUTING-H-COMPONENT-FETCH`; `examples/store/devices/__tests__/devices.listener.test.ts` — the group "hydration from the address".
**Code:** `examples/store/devices/devices.listener.ts` — `HYDRATION FROM THE ADDRESS`.

### An optimistic edit keeps the old value with `keepBefore`

**Why:** a restore that puts an old copy back can remove a newer edit of the user.
**Rule:** the reducer case of the request action writes the new value. The first line of the effect after the payload, before any `await`, is `const kept = keepBefore(api, <a selector of the value>)`. A failure dispatches the failure action with `restore: kept.toRestore()`. `toRestore` gives null when a later write changed the value. The reducer puts `restore` back only when it is not null. No effect calls `getOriginalState` directly. An edit can also wait for the answer of the server, as an ordinary request: the optimistic form is a default, not a requirement.
**Check:** `STORE-H-RESTORE-UNCHECKED`; `examples/store/devices/__tests__/devices.listener.test.ts` — "a failure does not put the old device back over a later rename", "two renames that fail, the later one first, give the first device back".
**Code:** `files/store/optimistic.ts`; `examples/store/devices/devices.listener.ts` — `AN OPTIMISTIC EDIT`; `examples/store/devices/devices.reducer.ts` — the three cases of `renameDevice`.

### A listener computes the list that the screen shows

**Why:** the list is prepared when its inputs change, so it is there when the user opens the screen. A list that a component filters is computed again in each render.
**Rule:** one entry has a `matcher` with each action that can change an input of the list. It calls a pure function of `src/lib/utils/<feature>/` and dispatches one action with the list. The reducer case assigns the list to `filteredItems`. The case of the action that stores the choice of the user does not filter.
**Check:** `STORE-H-REDUCER-DECISION`; `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a filtered list"; `examples/store/devices/__tests__/devices.reducer.test.ts` — "modelFilterChanged stores the choice and does not filter".
**Code:** `examples/store/devices/devices.listener.ts` — `A FILTERED LIST`; `examples/lib/utils/devices/filterDevices.ts`.

### The work of a dialog is an action of the domain branch

**Why:** a dialog that does the work itself is a second place that holds the progress and the result of the work.
**Rule:** the entry on the confirm action of a dialog reads the draft from the state, dispatches the request action of the domain branch, and dispatches the action that closes the dialog. The `ui` listener calls no `api/` function of the domain branch.
**Check:** `examples/store/ui/__tests__/ui.listener.test.ts` — "Save sends the rename of the devices branch with the name that the user typed, and closes the dialog".
**Code:** `examples/store/ui/ui.listener.ts` — `renameDialogConfirmed` under `A DIALOG`.

### Each event of a live feed comes into the store as an action

**Why:** a callback that writes the result of an event decides outside a listener, and a feed can send the same event again.
**Rule:** one entry opens the feed through `api/`, and closes it when the app does not need it. The callback for an event only dispatches `<thing>EventReceived`, which has no reducer case. The callback for an error only dispatches `<thing>Failure` with `thrownFailure`. A second entry, on `<thing>EventReceived`, drops an event that the branch applied already, with a comment line `// expected: <reason>`. Then it dispatches one action that stores the number of the event, and one action that says what the event did.
**Check:** `examples/store/devices/__tests__/devices.listener.test.ts` — the group "a live feed".
**Code:** `examples/store/devices/devices.listener.ts` — the two entries under `A LIVE FEED`; `examples/store/devices/devices.reducer.ts` — the cases of `deviceEventAccepted`, `deviceSeen` and `deviceRemoved`.

### The decision log says what the app does with a fast feed

**Why:** each event that comes into the store runs each reducer and each selector of the screen. A feed can send more events in one second than the screen can show. Code that dispatches each event does not say if a person made that choice.
**Rule:** for each live feed, the decision log of the project (`docs/decisions.md`) has one entry. The entry gives the largest number of events in one second that the feed can send, and one of two choices with its reason: the listener dispatches each event, or the listener collects the events and dispatches one action for each period. The two choices are equal: no choice is the default, and a feed with no entry is the mistake.
**Check:** `STORE-M-FEED-NO-DECISION`
**Code:** `examples/store/devices/devices.listener.ts` — `A LIVE FEED` dispatches each event. No shipped code collects events: a listener that does it needs the nuance mark of [SKILL.md](SKILL.md).

### A branch puts away its own state

**Why:** a branch that cleans the state of a second branch must know the shape of that state, and breaks when the shape changes.
**Rule:** when an action of one branch makes state of a second branch stale, the second branch has an entry on that action in its own listener file. The first branch dispatches nothing for the second branch.
**Check:** `examples/store/ui/__tests__/ui.listener.test.ts` — the group "clean-up".
**Code:** `examples/store/ui/ui.listener.ts` — `CLEAN-UP`.

### One listener runs the clock

**Why:** a timer in a listener is a wait that some code must stop. Each stop is a case that the tests of one branch do not find.
**Rule:** an app that shows a value that changes with time has one `clock` branch, with the time now and the period of a tick. Its one entry, on `appStarted`, stores the time at once and then at each tick, with the shipped `eachTick`. No other effect has a timer, a `delay` or a loop that waits.
**Check:** the nuance check (a timer, `delay`); `examples/store/clock/__tests__/clock.listener.test.ts` — the group "the clock".
**Code:** `examples/store/clock/` — the whole branch; `files/store/waits.ts` — `eachTick`.

### A deadline is a time in the state

**Why:** a wait for each deadline is a wait that must stop when the thing goes away. A time in the state goes away with the thing.
**Rule:** work that must occur at a set time stores the time of the end in the state. The listener computes it as the time now plus a parameter of the branch. An entry on `clockTicked` compares the time of the payload with the stored time, and dispatches the action for the work.
**Check:** `examples/store/ui/__tests__/ui.listener.test.ts` — the group "a deadline".
**Code:** `examples/store/ui/ui.listener.ts` — `A DEADLINE`, and `noticeShown` under `CLEAN-UP`.

### A listener reads any branch

**Why:** a branch that cannot read a second branch keeps a copy of its data, and the copy goes stale.
**Rule:** `api.getState()` gives the whole state, and an effect reads any branch of it. If a named selector for the value exists, the effect uses it. If none exists, the effect reads the field directly.
**Check:** `STORE-M-SECOND-COPY`, `STORE-L-SELECTOR-NOT-REUSED`
**Code:** `examples/store/ui/ui.listener.ts` — `selectDevice` and `selectNow` are selectors of other branches; `examples/store/devices/devices.listener.ts` — `state.devices.byId` under `A FILTERED LIST`.

### Listeners talk through actions, in any order

**Why:** an effect that is correct only after a different effect breaks when a line of `src/store/listener.ts` moves.
**Rule:** an effect does not call a function of a different listener file: it dispatches an action. The listener arrays of `src/store/listener.ts` work in any order. The one exception is of `building-ripe-flows`: the address listeners of the journeys are last.
**Check:** `FLOWS-H-ADDRESS-NOT-LAST`
**Code:** `examples/store/ui/ui.listener.ts` — `renameDialogConfirmed` dispatches `renameDevice` of the devices branch.
