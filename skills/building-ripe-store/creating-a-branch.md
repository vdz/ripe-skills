# Creating a Branch

## When to read this

- A feature needs a new branch of the store.
- A branch has its files, and nothing occurs when its actions go.

Each step below names the file to copy and the guide with its rules. Do not write a file from a description when an example exists.

## Step 0: State Composition is a Human Decision

The owner decides what the state holds and which branch holds it. Each later step follows from that decision. Agree these points before the first file.

1. **The branch.** Does a branch that exists hold the new data, or does the feature get a new branch? A value about the screen that belongs to no feature is in `ui`: the theme, the dialogs, a notice. A value about the app itself is in `app`: started, online, the language.
2. **The shape.** Is the data a collection (`items` and `byId`)? Does it need a status? Does a screen show it after a filter (`filteredItems`)?
3. **The start.** What asks for the data: the arrival on a route, the start of the app, or an action of the user?
4. **The other branches.** Which data is in a different branch already and must not get a second copy?
5. **The address.** Which values are in the URL: a chosen id, a mode, a filter? The state stays the source for the screen; a listener updates it when the address changes. See `building-ripe-routing` → [Routes Are Feature Affordances](../building-ripe-routing/SKILL.md#design-the-addresses-first).

Give the owner the proposed composition in writing, and get an approval. Then start Step 1.

If a spec or an interview came before this task, Step 0 is a read of those decisions, not a second interview. If nothing came before, Step 0 is the interview.

**With nobody to ask.** An agent that runs with no owner present does not stop at Step 0 and does not skip it. It makes each decision above. It writes each decision with its reason in the decision log of the project (`docs/decisions.md`), and lists it in the hand-off as an open question for the owner.

## The steps

Make the folder `src/store/<feature>/`. Copy each file from the nearest example, in this order. Change only the names, the types and the work.

| Step | File | Copy from | Rules |
|---|---|---|---|
| 1 | `types.ts` — the state, the const maps, the payload interfaces | `examples/store/devices/types.ts` | [state-shape.md](state-shape.md), [action-payloads.md](action-payloads.md) |
| 2 | `<feature>.actions.ts` — one `createAction` line for each action | `examples/store/devices/devices.actions.ts` | [action-payloads.md](action-payloads.md) |
| 3 | `<feature>.reducer.ts` — `initialState`, and one case for each stored action | `examples/store/devices/devices.reducer.ts` | [state-shape.md](state-shape.md), [listeners.md](listeners.md#a-reducer-case-has-no-business-logic) |
| 4 | `<feature>.selectors.ts` | `examples/store/devices/devices.selectors.ts` | [selectors.md](selectors.md) |
| 5 | `api/<function>.ts` — one function in each file, with its test | `examples/store/devices/api/` | [api.md](api.md) |
| 6 | `<feature>.listener.ts` — copy the groups that are nearest to the work | The table of groups in [listeners.md](listeners.md) | [listeners.md](listeners.md) |
| 7 | `__tests__/` | `examples/store/devices/__tests__/` | [testing.md](testing.md) |
| 8 | Register the branch in `src/store/store.ts` and `src/store/listener.ts` | — | The first rule below |
| 9 | Run the checks | — | The second rule below |

A branch for the screen (`ui`) or for the time (`clock`) is copied whole from `examples/store/ui/` or `examples/store/clock/`. The helpers that the groups use are shipped: copy `files/` into `src/`, with the same relative paths, one time for each app.

## Rules

### A branch is live only after two edits

**Why:** a reducer that is not in the map has no state, and a listener array that is not in the list never runs. Neither gives an error, and the tests of the branch pass.
**Rule:** add `<feature>: <feature>Reducer` to the `reducer` map in `src/store/store.ts`. Add the listener array of the branch to the `listeners` list in `src/store/listener.ts`. A branch with no state has only the second edit. The order of the list has one rule: the address listeners of the journeys are last.
**Check:** a search for `<feature>Reducer` in `src/store/store.ts` and for the listener of the branch in `src/store/listener.ts` gives one line each; `FLOWS-H-ADDRESS-NOT-LAST`
**Code:** `ripe-init` → `files/store/store.ts`, `files/store/listener.ts`.

### A branch is done when the four checks pass

**Why:** each check finds a different error: a type that does not fit, a cast, a case with no test, a construct that the examples do not use.
**Rule:** run the type check, the lint, the tests and the nuance check of `ripe-audit` (`scripts/nuance-marks.mjs src`). Each one passes with no suppression. A construct that the nuance check names has a `// NUANCED: <reason>` mark, and the hand-off lists it.
**Check:** the four commands end with no error.
**Code:** [SKILL.md → The nuance mark](SKILL.md#how-to-use-this-skill).
