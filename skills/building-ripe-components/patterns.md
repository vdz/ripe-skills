# Writing a Component

## When to read this

- A feature needs a new component, or a component needs a change.
- A component must show a loading, failed or empty state.
- A component must show a list.
- A component has a text field, a dialog or a button that starts work.
- A component must attach something to an element of the page, such as a video or a dialog.

The rules of a style file are in [styled.md](styled.md). The rules that a step of a journey adds are in [building-ripe-flows → flow-components.md](../building-ripe-flows/flow-components.md).

## Rules

### Each component is a folder with the same files

**Why:** see why 4. A component with one file gets a style, a type or a test later. With the same folder for each component, that is a new file and no move.
**Rule:** a component is `src/components/<Name>/`, with `<Name>.tsx`, `<Name>.styled.tsx` and `index.ts`. `index.ts` has one line: `export { <Name> } from './<Name>';`. The folder has `types.ts` only when the component owns a type, and each type that it owns is there. Each React component of the app is under `src/components`.
**Check:** `ORG-L-COMPONENT-FOLDER`, `ORG-L-INDEX-CONTENTS`, `ORG-M-SECOND-TREE`, `COMPONENT-M-INLINE-TYPE`
**Code:** `examples/components/DeviceRow/` — the four files and the test folder.

### A component file has two sections: SETUP and RETURN

**Why:** see why 3. A reader knows where each line is: what the component reads, then what it shows.
**Rule:** the component is a function declaration: `export function <Name>()`. Under `// ═══ SETUP ═══` it calls hooks and nothing more: `useAppDispatch`, `useAppSelector`, `useFlowStep`, a shipped hook. Under `// ═══ RETURN ═══` it has its exits and one `return`. The file has no other function. A value that the component must compute comes from a selector. No file of a component has more than 150 lines: a larger component has a second job, and that job is a second component.
**Check:** `COMPONENT-L-HEAVY`
**Code:** `examples/components/DevicePage/DevicePage.tsx`.

### A component takes an id, and reads the rest from the store

**Why:** see why 2. A parent that passes a whole thing must read it first, and the child then changes with each change of the thing.
**Rule:** a prop is an id. The component reads what it shows with a selector that takes the id. A component with no parent that knows an id takes no props. A wait, a limit or a flag of a feature is a field of the state, and not a prop: [building-ripe-store → state-shape.md](../building-ripe-store/state-shape.md#a-parameter-is-a-field-of-the-initial-state).
**Check:** `COMPONENT-M-FAT-CHILD-PROP`, `COMPONENT-M-PARAM-PROP`
**Code:** `examples/components/DeviceRow/DeviceRow.tsx` with `types.ts` — `DeviceRowProps`; `examples/components/DevicesPage/DevicesPage.tsx` — no props.

### A component file has no `useState`, `useRef` or `useEffect`

**Why:** see why 2. A hook that holds a value (`useState`, `useRef`, `useReducer`) makes the component a second source: the value is in the store, and a selector reads it. A hook that runs an effect (`useEffect`, `useLayoutEffect`) starts work at a time that the render chose. A hook that keeps a computed value (`useMemo`, `useCallback`) has nothing to keep, because a component computes nothing.
**Rule:** no file under `src/components` calls `useState`, `useRef`, `useEffect`, `useLayoutEffect`, `useReducer`, `useMemo` or `useCallback`. What the component shows is in the state: [building-ripe-store → state-shape.md](../building-ripe-store/state-shape.md#what-a-component-shows-is-in-the-state). A comment at the line does not permit the hook. A rare case that needs one of them, such as `useLayoutEffect` to read the size of an element, is a hook in `src/hooks/` with the nuance mark: see the next rule.
**Check:** `COMPONENT-M-USESTATE`
**Code:** `examples/components/RenameDialog/RenameDialog.tsx` — the draft and the open flag come from `selectRenameDialog`.

### An attach to the DOM goes through a shipped hook

**Why:** some work needs an element of the page: a camera stream goes to a `<video>`, and `showModal()` is a call on a `<dialog>`. One hook does that work in the same way each time, and the component stays flat.
**Rule:** the component renders the element only while the state says that the work is ready, and it puts the ref of `useStartOnActivation(start)` on the element. `start` is a function of a service module. It receives the element, and it returns the function that stops the work. The hook is in `src/hooks/`, and it is the only shipped hook of this kind. A hook that a project writes is in `src/hooks/` and has the nuance mark.
**Check:** the nuance check (`hook`); `ORG-M-SECOND-TREE`
**Code:** `files/hooks/useStartOnActivation.ts`; `examples/components/RenameDialog/RenameDialog.tsx` with `examples/lib/modules/modal/modal.ts`; `building-ripe-flows` → `examples/components/PhotoStep/PhotoStep.tsx`.

### A component asks for no data

**Why:** see why 1. The data of a page arrives because the address names the page, and a listener reads the address.
**Rule:** a component calls no `api/` function, and it dispatches no request when it renders. It reads the status and the data with selectors. The rule for the data of a page is in [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#a-listener-asks-for-the-data-of-a-page-a-component-does-not).
**Check:** `COMPONENT-M-USEEFFECT-FETCH`, `ROUTING-H-COMPONENT-FETCH`
**Code:** `examples/components/DevicesPage/DevicesPage.tsx` — it reads `selectDevicesScreen` and dispatches nothing when it renders.

### The exits come first in RETURN

**Why:** see why 3. Each state of the page that is not the content has one line, and the content has no condition around it.
**Rule:** the lines immediately after `// ═══ RETURN ═══` are the exits, one `if` for each: the thing is not there, the data loads, the request failed, the list is empty. An exit returns `null` or one element with its own `data-testid`. The `return` of the content comes after them.
**Check:** `examples/components/DevicesPage/__tests__/DevicesPage.test.tsx` — one test for each exit.
**Code:** `examples/components/DevicesPage/DevicesPage.tsx`; `examples/components/DevicePage/DevicePage.tsx` — the exit for a device that is not in the list.

### JSX compares one value, sets one boolean attribute, and maps a list

**Why:** see why 1 and why 3. A computation in the JSX is a decision that only a render test reaches.
**Rule:** JSX has three forms of logic and no other.

| Form | Example |
|---|---|
| One comparison that shows or hides an element | `{preview === 'open' && <PhotoStepVideo … />}` |
| One comparison that sets a boolean attribute | `disabled={targets.length === 0}` |
| A map of a list of ids to one element | `{items.map((id) => <DeviceRow key={id} id={id} />)}` |

JSX has no `? :`, no condition with two comparisons, and no `filter`, `sort` or `reduce`. A list item that reads the store is its own component. A value that needs more than one comparison is a selector with a name.
**Check:** `COMPONENT-M-JSX-COMPUTES`
**Code:** `examples/components/DevicesPage/DevicesPage.tsx` — the map; `building-ripe-flows` → `examples/components/PhotoStep/PhotoStep.tsx` — the first form; `examples/components/CleanupSelectStep/CleanupSelectStep.tsx` — the second form, and a map of the list that `selectCleanupOptions` gives.

### One tap, one action

**Why:** a handler with two dispatches lets a listener see the state between them, and the order becomes a rule that nobody wrote.
**Rule:** a handler is an arrow function in the JSX that dispatches one action: `onClick={() => dispatch(renameDialogRequested({ deviceId }))}`. The payload holds an id and the value that the user gave: [building-ripe-store → action-payloads.md](../building-ripe-store/action-payloads.md#a-payload-from-a-component-holds-an-id-not-the-thing). When a tap must do two things, the listener of that one action does them.
**Check:** `FLOWS-M-ONE-TAP-ONE-ACTION`; `examples/components/DevicePage/__tests__/DevicePage.test.tsx` — the tap dispatches one action.
**Code:** `examples/components/DevicePage/DevicePage.tsx`.

### Each element that the user can tap or type in has a handler

**Why:** a button with no handler passes the type check and the tests, and does nothing for the user.
**Rule:** each button, field and link in the JSX has an `onClick`, an `onChange` or a target. An element that does nothing is not a button, a field or a link.
**Check:** `COMPONENT-H-NO-HANDLER`
**Code:** `examples/components/DeviceRow/DeviceRow.tsx` — the link; `examples/components/DevicePage/DevicePage.tsx` — the button.

### A text field shows the value of the store

**Why:** see why 2. The text that the user typed is a value that a listener needs: to search, to validate, to send.
**Rule:** the `value` of a field is a selector. Its `onChange` dispatches one action with the text of the event. The component holds no copy of the text. A request that the text starts waits in the listener: [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#typed-text-waits-with-latestrun).
**Check:** `COMPONENT-M-USESTATE`; `examples/components/DevicesPage/__tests__/DevicesPage.test.tsx` — "typing in the search field dispatches one searchChanged with the whole text".
**Code:** `examples/components/DevicesPage/DevicesPage.tsx` — the search field; `examples/components/RenameDialog/RenameDialog.tsx` — the draft.

### A dialog shows while the state says so

**Why:** see why 2. A listener opens a dialog and closes it, so the open flag is a value of the store.
**Rule:** the dialog component reads its entry of `ui.dialogs` and returns `null` while `show` is false. Each button of the dialog dispatches one action of the `ui` branch. The listener does the work of the confirm: [building-ripe-store → listeners.md](../building-ripe-store/listeners.md#the-work-of-a-dialog-is-an-action-of-the-domain-branch). The entry is declared in the state: [state-shape.md](../building-ripe-store/state-shape.md#each-dialog-has-one-declared-entry-in-uidialogs).
**Check:** `examples/components/RenameDialog/__tests__/RenameDialog.test.tsx`.
**Code:** `examples/components/RenameDialog/RenameDialog.tsx`.

### A button waits while its work is in progress

**Why:** the listener drops a second tap, but a button that looks ready and does nothing looks broken.
**Rule:** a button whose action starts a request is `disabled` while the status of that request is `loading`.
**Check:** `building-ripe-flows` → `examples/components/UpdateStep/__tests__/UpdateStep.test.tsx` — "while the install runs, says so and disables both buttons".
**Code:** `building-ripe-flows` → `examples/components/UpdateStep/UpdateStep.tsx`.

### Each element has a `data-testid`

**Why:** a test finds an element with a name that stays the same when the text, the language or the markup changes.
**Rule:** each element in the return has a `data-testid`, written in the JSX. The name is the name of the component in kebab case, then the part: `device-row`, `device-row-name`. The root element has the name of the component alone. In a list item, the id of the item comes after the name of the component: `device-row-<id>`, `device-row-<id>-name`.
**Check:** each test of `examples/components/` finds its elements with `getByTestId`: [building-ripe-tests → component-tests.md](../building-ripe-tests/component-tests.md).
**Code:** `examples/components/DeviceRow/DeviceRow.tsx`.

### The text of a screen comes from the locale

**Why:** a word in a component is a word that a second language does not reach.
**Rule:** no file under `src/components` has a word that the user reads. Each one is a field of `src/assets/locales/en.ts`, and the component reads it as `text.<screen>.<field>`. A text with a value goes through `fill(text.<screen>.<field>, { <name>: <value> })`. The same applies to `title`, `aria-label`, `placeholder` and `alt`. No file next to a component holds text.
**Check:** `COMPONENT-M-LITERAL-TEXT`
**Code:** `examples/components/DevicesPage/DevicesPage.tsx`; `ripe-init` → `files/assets/locales/`.

### The return lists its children

**Why:** see why 3. A table that maps a key to a component is a second declaration of the screen, and a reader must run it to know what shows.
**Rule:** a component names each child in its JSX. Each child decides from the state if it shows, and returns `null` when it does not. No component renders from an array or a record of components.
**Check:** `COMPONENT-M-RENDER-REGISTRY`
**Code:** `building-ripe-flows` → `examples/components/Capture/Capture.tsx` — the host lists the steps, and each step returns `null` while it is not the current one.

### A control that many screens show is one primitive

**Why:** a button that each screen declares for itself has as many styles as screens.
**Rule:** a button is the shipped `Button`, and a line of status text is the shipped `Message`. A component does not declare a button or a message of its own in its style file. A project adds a primitive in the same form: a folder under `src/components` with a name that says what the control is.
**Check:** `COMPONENT-L-OWN-BUTTON`
**Code:** `files/components/Button/`, `files/components/Message/`; `building-ripe-flows` → `examples/components/CaptureIntroStep/CaptureIntroStep.tsx` — a step that uses the two.

### A component navigates only on a tap, and reads no address

**Why:** see why 1. A listener stores what the address names, and a listener corrects an address.
**Rule:** the rules are in [building-ripe-routing → navigation.md](../building-ripe-routing/navigation.md#a-component-navigates-when-the-user-taps-and-for-no-other-cause): a component moves the address with a `Link`, or with `useNavigate()` in the handler of a tap, and no component calls `useParams()`.
**Check:** `ROUTING-M-URL-DERIVED-STATE`
**Code:** `examples/components/DeviceRow/DeviceRow.tsx` — the link; `examples/components/DevicePage/DevicePage.tsx` — `selectSelectedDevice`.

## Rules with no shipped example

These rules stay from the earlier form of the skill. No shipped component shows them yet.

- A tooltip is the `title` attribute of the element, and not a component.
- A line between two parts is a border in the style file, and not an element in the JSX.
- A type whose values must differ from each other value of the same primitive, such as markup that is safe to render, is a class with a private field. A branded primitive needs a cast, and a cast needs the nuance mark.
- A family of components can have one folder under `src/components` that holds the folder of each of them.

## Next

- The style file of the component: [styled.md](styled.md).
- The test of the component: [building-ripe-tests → component-tests.md](../building-ripe-tests/component-tests.md).
