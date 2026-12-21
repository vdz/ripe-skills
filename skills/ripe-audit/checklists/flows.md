# Flows Checklist — against `building-ripe-flows`

**Scope gate:** these checks apply only when the project runs the flow engine: `src/store/flows/` exists. If it does not exist, skip this checklist (do not emit N/A cards).

**Rule sources** name a guide of `building-ripe-flows` and the title of the rule in it.

**`$RIPE`** is the folder that holds the Ripe skills: the parent of the folder of this skill. Set it before the first search. Run each search from the root of the project.

**A search with a pipe** uses `grep` and `xargs`, because `rg` is a shell function in some agents and `xargs` cannot call it.

**A search with `-P`** needs an `rg` that has PCRE2. `rg --pcre2-version` shows it.

Fourteen cards are one search: each hit that the card names is a finding, with no reading of intent. Three cards are a judgment: the auditor reads the code that the search shows.

---

## FLOWS-H-ENGINE-EDITED — A shipped file was changed

**Rule source:** building-ripe-flows/engine.md → "The engine is copied"; SKILL.md → why 5, "Hard cases are copied, not written".
**Why it matters:** a changed copy is not the code that the tests of the skill proved.
**Severity:** H
**Search:**
```
diff -rq "$RIPE/building-ripe-flows/files" src | grep '^Files'
diff -rq "$RIPE/building-ripe-flows/files-local-persistence" src | grep '^Files'
```
- Each line is a shipped file that differs from its source → H.
- One line is expected: `src/store/flows/flows.reducer.ts`. Run `diff "$RIPE/building-ripe-flows/files/store/flows/flows.reducer.ts" src/store/flows/flows.reducer.ts`. A changed line outside the `initialState` literal → H.
**Not a finding:**
- The entries of `initialState` in `flows.reducer.ts`: this is the place where the app declares its flows.
- A shipped file that the project does not have (an app with no gate has no need for `gate.ts`).
**Fix template:** Copy the file again from `building-ripe-flows/files/` or `building-ripe-flows/files-local-persistence/`. Move the code of the feature to `src/store/<feature>/` and `src/lib/utils/<feature>/`.

---

## FLOWS-H-CURRENTSTEP-WRITER — `currentStep` is assigned outside the engine

**Rule source:** building-ripe-flows/the-brain-listener.md → "Only the brain commits a move".
**Why it matters:** a second writer of `currentStep` can show a step that the journey did not reach.
**Severity:** H
**Search:**
```
rg -n 'currentStep\s*=[^=]' src --glob '!src/store/flows/**' --glob '!**/__tests__/**'
```
- Each hit is an assignment → H.
**Not a finding:** none. (The engine is graded by `FLOWS-H-ENGINE-EDITED`.)
**Fix template:** Remove the assignment. The code dispatches a request (`flowNext`, `flowBack`, `flowGoto`), and the brain of the feature dispatches `flowSetCurrent`.

---

## FLOWS-M-MOVE-OUTSIDE-BRAIN — A move is committed outside the brain

**Rule source:** building-ripe-flows/the-brain-listener.md → "Only the brain commits a move", "A named request never names another step".
**Why it matters:** the order of the steps is then in two places, and the second place skips the checks of the brain.
**Severity:** M in a listener; H in a component or a hook.
**Search:**
```
rg -n 'flowSetCurrent\(|flowDone\(' src --glob '!src/store/flows/**' --glob '!**/__tests__/**'
```
- A hit that is not in `src/store/<feature>/<feature>.listener.ts`, in an effect whose trigger is `actionCreator: flowNext`, `flowBack` or `flowGoto` → a finding.
```
rg -n 'flowGoto\(' src/store --glob '*.listener.ts' --glob '!src/store/flows/**' --glob '!**/__tests__/**'
```
- A hit whose `step` is not the step that the `onStep` check of the same effect names → a finding: the effect chooses the destination.
**Not a finding:** `flowGoto` to the step of the `onStep` check of the same effect. A retry, a "Check again" and a tap that starts work on a server enter their own step again, and the brain commits it.
**Fix template:** The effect stores its result with `setStepData` and dispatches `flowNext`. The brain reads the result and chooses the step.

---

## FLOWS-H-BRAIN-NO-GOTO — A brain has no entry for `flowGoto`

**Rule source:** building-ripe-flows/the-brain-listener.md → "Only the brain commits a move"; journey-address.md → "A run comes back after a refresh only with local persistence on".
**Why it matters:** the restore of local persistence asks the brain for the current step with `flowGoto`. With no entry, the restored step shows and its work does not start.
**Severity:** H in an app with local persistence on (`src/store/snapshot/` is there); M in other apps.
**Search:**
```
grep -rl --include='*.listener.ts' 'actionCreator: flowNext' src/store | xargs grep -L 'actionCreator: flowGoto'
```
- Each file in the output is a brain with no `flowGoto` entry → a finding.
**Not a finding:** none.
**Fix template:** A journey with an address copies the `flowGoto` entry of `examples/store/troubleshoot/troubleshoot.listener.ts` (`mayReturnTo`). A journey with no address copies the `flowGoto` entry of `examples/store/cleanup/cleanup.listener.ts` (only the current step).

---

## FLOWS-M-GENERATED-FLOWS — A flow is built by code, or declared outside `flows.reducer.ts`

**Rule source:** building-ripe-flows/engine.md → "A flow is declared literally".
**Why it matters:** a reader finds each journey and its steps in one place; a function that builds the declaration hides them.
**Severity:** M
**Search:**
```
rg -n 'createFlowsReducer|FlowDefinition|steps: \[' src --glob '!**/__tests__/**'
```
- `createFlowsReducer` or `FlowDefinition` → M.
- `steps: [` that is the step list of a flow → M: in `flows.reducer.ts` the list is `uniqueSteps([...])`; in a different file it is a second declaration.
**Not a finding:** a `steps:` field of an object that is not a flow.
**Fix template:** Declare the flow as one literal entry of `initialState` in `flows.reducer.ts`, with `steps: uniqueSteps([...])`. Put the flow id and the `STEP` map in `src/store/<feature>/types.ts`.

---

## FLOWS-M-FAT-ENGINE-LISTENER — The engine holds a listener

**Rule source:** building-ripe-flows/engine.md → "The engine holds no listener".
**Why it matters:** a listener in the engine moves each journey the same way, so the special case of one journey breaks the others.
**Severity:** M
**Search:**
```
rg -n '^\s*effect:|startListening' src/store/flows src/store/journey
```
- Each hit → M.
**Not a finding:** the entries of the shipped `src/store/flows/flows.listener.ts` in an app with local persistence on. `FLOWS-H-ENGINE-EDITED` proves that the file is equal to its source.
**Fix template:** Move the entry to the listener of the feature that needs it. A journey that moves in the declared order copies the brain of `examples/store/cleanup/cleanup.listener.ts`.

---

## FLOWS-M-ONE-TAP-ONE-ACTION — A handler dispatches two actions

**Rule source:** building-ripe-flows/flow-components.md → "One tap, one action".
**Why it matters:** a listener can see the state between the two dispatches, and their order becomes a rule that nobody wrote.
**Severity:** M
**Search:**
```
rg -nU '\b(dispatch|setData|next|back|start|cancel)\([^\n]*\)[;,]?\s*(dispatch|setData|next|back|start|cancel)\(' src/components --glob '!**/__tests__/**'
```
- Each hit is two actions, one after the other, in one handler → M.
**Not a finding:** none.
**Fix template:** Add `<step><Verb>Requested` to the actions of the feature. The handler dispatches only that. Its effect checks `onStep`, stores with `setStepData`, and dispatches `flowNext`. Copy `triageSubmitRequested` from `examples/store/troubleshoot/troubleshoot.listener.ts`.

---

## FLOWS-H-URL-SYNC-IN-COMPONENT — A component of a journey calls the router

**Rule source:** building-ripe-flows/journey-address.md → "The address asks, and the brain decides"; flow-components.md → "A step does not call the router".
**Why it matters:** a navigation from a step changes the address before the brain decided, and a component that moves the flow from the URL is a second writer of `currentStep`.
**Severity:** H
**Search:**
```
grep -rlE "@/store/flows|@/components/(FlowHost|ProgressHeader)" src/components --exclude-dir=__tests__ | xargs grep -nE "react-router|[nN]avigate\(|window\.(history|location)"
```
The first part lists the components of a journey: the hosts and the steps. The second part finds a router import or a history call in them.
- Each hit → H.
**Not a finding:** none. (A component that is not part of a journey is graded by `routing.md`.)
**Fix template:** Remove the router call. A button of a step dispatches `next()` or `back()`. The address is written by the copied `<feature>.address.listener.ts`.

---

## FLOWS-M-JOURNEY-HISTORY — A journey writes the address with its own code

**Rule source:** building-ripe-flows/journey-address.md → "Each step of a journey has its own URL", "The address code is copied, and the journey declares only its paths".
**Why it matters:** Back, Forward, a typed address and a refresh have 18 cases. The shipped address code has a test for each one; code that a journey writes for itself does not.
**Severity:** M
**Search:**
```
rg -n 'navigate\(' src/store src/lib --glob '!src/store/journey/**' --glob '!src/lib/modules/router/**' --glob '!**/__tests__/**'
```
- A hit in a file of a feature that has a flow (`src/store/<feature>/`, `src/lib/utils/<feature>/`) → M.
- `src/store/<feature>/<feature>.address.listener.ts` has a line that `examples/store/troubleshoot/troubleshoot.address.listener.ts` does not have, other than the names: the flow id, the two path functions, the import lines → M.
- A feature whose host component is the `element` of a route, with no `<feature>.address.listener.ts` → M.
**Not a finding:**
- A listener of a feature with no flow that sends the user to a different screen.
- A child journey that is shown inside a step of its parent: it has no address.
**Fix template:** Copy `examples/store/troubleshoot/troubleshoot.address.listener.ts` (or the `capture` one, for a journey about one entity) and its path file. Change the flow id and the two path functions. Remove each other router call from the feature.

---

## FLOWS-H-DONE-BY-CURRENTSTEP — A file reads `currentStep` and does not read `status`

**Rule source:** building-ripe-flows/engine.md → "A reader asks the status, not the step"; flow-components.md → "The result is a component that reads the status".
**Why it matters:** `flowDone` and `flowCancel` leave `currentStep` on the last step, so a reader of `currentStep` alone shows a step of a run that ended.
**Severity:** H
**Search:**
```
grep -rlE '[cC]urrentStep' src --include='*.ts' --include='*.tsx' --exclude-dir=__tests__ --exclude-dir=flows | xargs grep -Li 'status'
```
- Each file in the output → H.
**Not a finding:** none. A step component uses `isActive` of `useFlowStep`, which reads the two; it does not read `currentStep`.
**Fix template:** A component uses `useFlowStep(FLOW_ID, STEP.x).isActive`, or `selectFlowStatus` for what the user sees after the run. A listener uses `onStep(api, FLOW_ID, STEP.x)`.

---

## FLOWS-M-NUANCE-NO-MARK — A nuanced construct has no nuance mark

**Rule source:** building-ripe-flows/SKILL.md → "How to use this skill"; flow-components.md → "A step component holds no effect hook"; gates-and-preflight.md → "The gate effect is `checkGate`".
**Why it matters:** a nuanced construct is correct only when its writer knows its special cases. A mark tells the reviewer where to look, and tells the owner what the skills do not cover.
**Severity:** M
**Search:**
```
node "$RIPE/ripe-audit/scripts/nuance-marks.mjs" src
```
The script searches the files that the builder wrote. It does not search the tests, the locale files, or the files that a skill ships. It finds: a hook that is not a store, router or flow hook; a timer; a cast; a lint or type suppression; `cancelActiveListeners`, `fork`, `take`, `condition`, `getOriginalState`, `delay`, `pause`; a history move.
- Each line below `NO MARK` → M.
- Each line below `MARKED` is not a finding. List these lines in the report, in the Skipped appendix, with the reason of each mark: each one is a question for the owner of the skills.
**Not a finding:** none.
**Fix template:** Use the shipped code that holds the construct (`arrivedOn`, `checkGate`, `useStartOnActivation`, the address listener). If no shipped code fits, put `// NUANCED: <reason>` on the line immediately before the construct and report it to the owner.

---

## FLOWS-H-ENTRY-NOT-IDEMPOTENT — An entry effect is not safe to repeat (judgment)

**Rule source:** building-ripe-flows/the-brain-listener.md → "An entry effect is safe to repeat", "Work that a server runs is joined, not started again", "What a step holds open is closed when the journey leaves the step".
**Why it matters:** a refresh, a retry and a return with Back each enter the step again, so the effect runs again.
**Severity:** H
**Search:**
```
rg -n -A14 'matcher: isAnyOf\([^)]*flowSetCurrent|actionCreator: flowSetCurrent' src/store --glob '!**/__tests__/**'
```
Read each effect that does the work of a step: it has an `await`, or it opens something. Ask: "what does the second run do?"
- The first line is not `if (!arrivedOn(api, FLOW_ID, STEP.x, action)) return;` → H.
- The effect adds to what the first run wrote: a push into an array, a counter, a second request that the first run does not replace → H.
- The effect opens something (a device, a subscription, a watch) and no entry closes it when the journey leaves the step → H.
- The app has local persistence on (`src/store/snapshot/` is there), so a run comes back after a refresh, and the effect starts work that a server runs (an install, an upload, a run of a job) with no read of a saved id first → H. The entry reads the saved id on each arrival. It starts the work only when no id is saved for the value that the work is for, and it stores the id with that value.
**Not a finding:**
- An effect that writes the same keys again with `setStepData`.
- An effect with no `await` that opens nothing: its first line is `isMine` or `arrivedOn`, and a second run writes the same values.
- The entry of a gate in the form of the shipped example: `if (!isMine(FLOW_ID, action)) return;` and then `await checkGate(api, gate);`. `checkGate` stops the older run itself.
- An entry that starts work of a server with no tap, in the form of the `confirm` step of `examples/store/capture/capture.listener.ts`.
- The entry that closes what a step holds open. Its trigger also has `flowDone` and `flowCancel`, and its first line is `isMine`.
**Fix template:** Copy the entry of the `connectivity` step from `examples/store/troubleshoot/troubleshoot.listener.ts`: `arrivedOn`, reset the values, do the work, `onStep` after the `await`, store the result. For work of a server, copy the entry of the `update` step of the same file (a tap starts the work) or the entry of the `confirm` step of `examples/store/capture/capture.listener.ts` (the step starts the work).

---

## FLOWS-H-FLAG-NOT-RESET — No entry effect writes an in-flight flag again (judgment)

**Rule source:** building-ripe-flows/the-brain-listener.md → "A second tap does nothing while the work is in flight".
**Why it matters:** a flag that is saved as set belongs to a request that stopped when the page went away. After a refresh no result comes to clear it, and the step refuses each tap.
**Severity:** H
**Search:**
```
rg -n 'setStepData\(.*patch: \{[^}]*: true' src/store --glob '*.listener.ts' --glob '!**/__tests__/**'
```
For each hit that is before the first `await` of a named request, note the step and the flag (`taking`, `installing`, `saving`). Then read the entry effects of that step (the trigger `isAnyOf(flowStart, flowSetCurrent)`).
- No entry effect of the step writes the flag → H.
- An entry effect writes the flag only inside a branch that a refresh does not reach → H.
**Not a finding:**
- A key such as `failed` or `installed` that says how the work ended. It is not an in-flight flag: no effect returns early on it.
- An app with local persistence off (no `src/store/snapshot/`): no run comes back after a refresh.
**Fix template:** Add the flag to the first `setStepData` of the entry effect of the step, as in the entry of the `photo` step of `examples/store/capture/capture.listener.ts` (`taking: false`) and the entry of the `update` step of `examples/store/troubleshoot/troubleshoot.listener.ts` (`installing: installId !== null`). A step with no entry effect gets one.

---

## FLOWS-H-DECISION-PLACEMENT — A decision is not in a pure function (judgment)

**Rule source:** building-ripe-flows/the-brain-listener.md → "A decision is a pure function"; flow-components.md → "A selector names the screen of a step", "One tap, one action".
**Why it matters:** a decision in a component is reached only by a render; a decision inside a listener is tested only through a store.
**Severity:** H in a component that names or computes a step; M in a component that chooses its screen; L in a brain.
**Search:**
```
rg -n 'flowGoto|nextStep|prevStep|steps\[|stepIndex' src/components --glob '!src/components/FlowHost/**' --glob '!src/components/ProgressHeader/**' --glob '!**/__tests__/**'
rg -n -A14 'actionCreator: flow(Next|Back|Goto)' src/store --glob '!**/__tests__/**'
```
- First search: each hit is a component that names a step or computes one → H.
- Second search: read each brain effect. A choice between two or more steps that the effect computes from the answers, with no function of `src/lib/utils/<feature>/` → L.
- Read each step component that shows more than one screen. A condition on the raw data of the step, and no selector that returns the name of the screen → M.
**Not a finding:**
- A brain that refuses a move: `return` with no dispatch.
- A brain that calls `nextStep(flow)` or `stepBehind(api, flow)` for a step with one possible destination.
**Fix template:** Move the choice to `src/lib/utils/<feature>/<decision>.ts` with one test for each case; copy `examples/lib/utils/troubleshoot/decide.ts`. For a screen, add one selector that returns its name; copy `selectBatteryScreen`.

---

## FLOWS-H-EFFECT-NOT-MINE — An effect of a flow action does not start with `isMine`

**Rule source:** building-ripe-flows/the-brain-listener.md → "An effect of a flow action starts with `isMine`".
**Why it matters:** the eight actions are shared by all flows, so an effect with no check also runs for the other journeys.
**Severity:** H
**Search:**
```
rg -nUP '(actionCreator: (flow(Start|SetCurrent|Next|Back|Goto|Done|Cancel)|setStepData)\b|matcher: (isAnyOf\([^)\n]*\b(flow(Start|SetCurrent|Next|Back|Goto|Done|Cancel)|setStepData)\b|isFlowMove\b|isFlowAction\b))[^\n]*\n[^\n]*effect:[^\n]*\n(?![^\n]*\b(isMine|arrivedOn|isChildDone)\()[^\n]*' src/store --glob '!src/store/flows/**' --glob '!src/store/journey/**' --glob '!**/__tests__/**'
```
The search finds each effect that a flow action triggers and whose first line names none of `isMine`, `arrivedOn` and `isChildDone`. It reads the form of the shipped examples: the trigger, then `effect:`, then the guard, on three lines.
- Each hit → H.
**Not a finding:** none.
**Fix template:** Make `if (!isMine(FLOW_ID, action)) return;` the first line of the effect. For an entry effect, the first line is `if (!arrivedOn(api, FLOW_ID, STEP.x, action)) return;`.

---

## FLOWS-H-NO-ONSTEP-AFTER-AWAIT — A listener of a journey does not ask `onStep` after an `await`

**Rule source:** building-ripe-flows/the-brain-listener.md → "A listener asks `onStep` again after each `await`".
**Why it matters:** while the work is in flight the user can leave the step, and a late result belongs to a run that is gone.
**Severity:** H
**Search:**
```
rg -nUP '\bawait [^\n]*\n(?!\s*(if \(!onStep\(|\}))[^\n]*' $(rg -l 'journey/guards' src/store --glob '*.listener.ts' --glob '!**/__tests__/**')
rg -n -A3 '\} catch' $(rg -l 'journey/guards' src/store --glob '*.listener.ts' --glob '!**/__tests__/**')
```
The searches read each listener file that imports the shipped guards. The first search finds each `await` whose next line is not `if (!onStep(` and is not the end of the block. An `await` inside an argument (`dispatch(done(await call()))`) is such a hit: the dispatch runs before a check. The second search shows each `catch`.
- Each hit of the first search → H.
- A `dispatch(` in a `catch`, after the report, with no `onStep` in its condition → H.
**Not a finding:** an `await` that is the last statement of its effect, as in `await checkGate(api, gate);` and in the copied address listener.
**Fix template:** Put `if (!onStep(api, FLOW_ID, STEP.x)) return;` on the line after the `await`; copy the entry of the `connectivity` step from `examples/store/troubleshoot/troubleshoot.listener.ts`.

---

## FLOWS-H-ADDRESS-NOT-LAST — An address listener is registered before a different listener

**Rule source:** building-ripe-flows/journey-address.md → "The address listeners are registered last"; the-brain-listener.md → "No listener relies on the order of registration".
**Why it matters:** `writeAddress` reads the flow after the brain decided; before the brain it writes the old step.
**Severity:** H
**Search:**
```
rg -nUP 'AddressListener,\s*(?!\w*AddressListener\b)\w+' src/store/listener.ts
```
The search reads the array of listeners. It finds each entry that comes after an `*AddressListener` and is not one. The name of each address listener in `src/store/listener.ts` ends in `AddressListener`, as in the shipped example.
- Each hit → H.
**Not a finding:** none.
**Fix template:** Move each `*AddressListener` to the end of the array in `src/store/listener.ts`.

---

## OK — what to report as compliant

- No shipped file changed → "OK — N shipped files are equal to their source; `flows.reducer.ts` differs only in `initialState`"
- `currentStep` has one writer → "OK — no assignment of `currentStep` outside the engine"
- Each move is committed by a brain → "OK — N `flowSetCurrent` / `flowDone` sites, all in the `flowNext`, `flowBack` and `flowGoto` effects of a feature listener"
- Flows are declared literally → "OK — N flows are declared in `flows.reducer.ts` with `uniqueSteps`"
- The engine holds no listener → "OK — `src/store/flows/` and `src/store/journey/` have no listener", or "… only the shipped `flows.listener.ts`" in an app with local persistence on
- Each brain answers `flowGoto` → "OK — N brains, each with an entry for `flowNext`, `flowBack` and `flowGoto`"
- One tap, one action → "OK — no handler in `src/components` dispatches two actions"
- No component of a journey calls the router → "OK — N journey components, no router import and no history call"
- The address is written by shipped code → "OK — N journeys with an address, each with the copied address listener; no other router call in their files"
- Done is read from `status` → "OK — each file that reads `currentStep` also reads `status`"
- Each nuanced construct has a mark → "OK — N files searched, no unmarked construct, M marked (listed in the appendix)"
- Each entry effect is safe to repeat → "OK — N/N entry effects that await or open something start with `arrivedOn` and write the same keys again"
- Each in-flight flag is written again on arrival → "OK — N in-flight flags, each written by the entry effect of its step"
- Each effect of a flow action starts with a guard → "OK — no effect of a flow action without `isMine`, `arrivedOn` or `isChildDone` on its first line"
- `onStep` follows each `await` → "OK — N journey listener files, each `await` is followed by `onStep` or ends its effect"
- The address listeners are last → "OK — N address listeners, all at the end of the array in `src/store/listener.ts`"
- Each decision is a pure function → "OK — N brains call a function of `lib/utils`; no component names a step"

## Changed IDs

A prior audit of a project can name these IDs.

- `FLOWS-M-INTERACTION-AS-INTENT` is now `FLOWS-M-ONE-TAP-ONE-ACTION`.
- `FLOWS-H-MIRROR-READ-BACK` is removed: the result of a step is kept only in the data of the step.
