# Components Checklist — against `building-ripe-components`

**Rule sources** name a guide of `building-ripe-components` and the title of the rule in it.

Each search runs from the root of the project. The shipped components of `ripe-init`, `building-ripe-components` and `building-ripe-flows` give no result.

A search of `src/components` does not read `src/hooks`. The two shipped hooks (`useStartOnActivation`, `useLocationBridge`) are there, and the nuance check reads each other hook.

---

## COMPONENT-H-NO-HANDLER — An element that the user can tap or type in has no handler

**Rule source:** building-ripe-components/patterns.md → "Each element that the user can tap or type in has a handler"
**Severity:** H
**Heuristics:**
```
rg -n '^export const \w+ = styled\.(button|input|select|textarea|a)\b' src/components --glob '*.styled.tsx'
rg -n '<(Button|Link)\b' src/components --glob '!**/__tests__/**' --glob '!*.styled.tsx'
```
For each styled element of the first search, and for each `Button` and `Link` of the second, read the JSX that uses it. The element must have an `onClick`, an `onChange` or a target (`to`, `href`).
**False positives:**
- An element with `disabled` and no handler that shows a fixed, not available control — note it, grade L.
- `<input type="hidden">`.
**Fix template:** Add the handler: one dispatch of one action. If the element does nothing, change it to an element that is not a button, a field or a link.

---

## COMPONENT-H-TRANSIENT-PROP — A state value goes to the style as a prop, a class or a selector on a parent

**Rule source:** building-ripe-components/styled.md → "A `data-*` attribute shows a state value, for the style and for the test"
**Severity:** H
**Heuristics:**
```
rg -n 'styled\.\w+<\{[^}]*\$\w+' src/components       # a styled element with a $-prop
rg -n 'styled\([^)]+\)<\{[^}]*\$\w+'  src/components  # styled(Base) with a $-prop
rg -n '<\w+\s+\$\w+' src/components                    # a $-prop in the JSX
rg -n 'className=' src/components --glob '!**/__tests__/**'   # a class in the JSX
rg -n '&\.[a-z-]+\s*\{' src/components --glob '*.styled.tsx'  # a class selector in a style file
rg -n '\[data-[a-z-]+(="[^"]*")?\]\s+[A-Za-z&.]' src/components --glob '*.styled.tsx'  # an attribute on a parent that styles a child
```
**False positives:**
- The `className` of the root element of `App` that holds only the class of the theme (`theme-<name>`).
- A class that a library sets by itself: `&.active` on a `NavLink` of React Router.
- An attribute selector with a pseudo-element after it (`&[data-online="true"]::after`): this is the same element.
**Fix template:** Put the value on the element that it changes, as a `data-*` attribute. The style file branches with `&[data-<name>="<value>"]`. A value with no fixed set of names is an inline `--_name` property with the type `LocalProperties`. Copy `building-ripe-components` → `examples/components/DeviceRow/`.

---

## COMPONENT-H-STYLED-INTERPOLATION — `${` in a style file

**Rule source:** building-ripe-components/styled.md → "A style file has no `${`"; "A style reads a token for each colour, space and text size"
**Severity:** H
**Heuristics:**
```
rg -n '\$\{' src/components --glob '*.styled.tsx'
rg -n 'ThemeProvider|\(\{\s*theme\s*\}\)' src
```
**False positives:** none.
**Fix template:** A state with a fixed set of names → a `data-*` attribute and an attribute selector. Any other value → an inline `--_name` property. A colour, a space or a text size → `var(--<token>)` of `src/assets/styles/tokens.css`. A value of a theme → a token that the theme file declares again, never a theme object in JavaScript.

---

## COMPONENT-M-LITERAL-TEXT — A word that the user reads is in a component

**Rule source:** building-ripe-components/patterns.md → "The text of a screen comes from the locale"
**Severity:** M (H when a file of text is next to a component: a second locale)
**Heuristics:**
```
rg -n '>[^<>{}]*[A-Za-z]{3,}[^<>{}]*<' src/components --glob '!**/__tests__/**'
rg -n '(title|aria-label|placeholder|alt)="[A-Za-z]' src/components --glob '!**/__tests__/**'
find src/components -name 'strings.ts' -o -name 'copy.ts' -o -name 'labels.ts'
```
**False positives:** a literal that is not language: a unit, a punctuation mark.
**Fix template:** Add the field to `src/assets/locales/en.ts`. The component reads `text.<screen>.<field>`. A text with a value goes through `fill(text.<screen>.<field>, { <name>: <value> })`. Delete the file of text next to the component.

---

## COMPONENT-M-RENDER-REGISTRY — A component renders from a table of components

**Rule source:** building-ripe-components/patterns.md → "The return lists its children"
**Severity:** M
**Heuristics:**
```
rg -nU 'Record<\s*\w+,\s*\(?[^>]*\)?\s*=>\s*(JSX\.Element|ReactElement|ReactNode)' src/components
rg -nU 'Record<\s*\w+,\s*(ComponentType|FC|FunctionComponent)\b' src/components
rg -n '\[step\]\(|\[stepId\]\(|registry\[' src/components
```
**False positives:** a `Record` of text keys or of asset paths: this is data, not components.
**Fix template:** Name each child in the JSX of the parent. Each child reads the state and returns `null` when it does not show. Copy `building-ripe-flows` → `examples/components/Capture/Capture.tsx`.

---

## COMPONENT-M-PARAM-PROP — A parameter of a feature is a prop

**Rule source:** building-ripe-components/patterns.md → "A component takes an id, and reads the rest from the store"
**Severity:** M
**Heuristics:**
```
rg -n '(Ms|Limit|Max\w*|Min\w*|allow\w+|threshold)\??:' src/components --glob 'types.ts'
rg -n '<\w+\b[^>]*\b(timeout\w*|allow\w+|max\w*|limit\w*)=' src/components --glob '!**/__tests__/**'
```
**False positives:** an attribute of HTML with such a name on a field (`maxLength`, `max`, `min`).
**Fix template:** Declare the parameter as a field of the `initialState` of the branch, with its unit in the name. The listener or the selector reads it from the state. The component takes no prop for it.

---

## COMPONENT-M-USESTATE — A component file calls a hook that holds a value, runs an effect or keeps a computed value

**Rule source:** building-ripe-components/patterns.md → "A component file has no `useState`, `useRef` or `useEffect`"; building-ripe-store/state-shape.md → "What a component shows is in the state"
**Severity:** M (H when the value is one that a listener or a second component needs)
**Heuristics:**
```
rg -n '\buse(State|Ref|Effect|LayoutEffect|Reducer|Memo|Callback)\b' src/components --glob '!**/__tests__/**'
```
**False positives:** none. A comment at the line (`UI-only`, `presentation only`) does not permit the hook. A nuance mark does not permit it in a component file: the hook goes to `src/hooks/` with the mark.
**Fix template:** Move the value to the store. The text of a field and a chosen filter go to the branch of the feature. An open dialog, the theme and a notice go to `ui`. A draft of a step goes to the data of the step (`setStepData`). A value that `useMemo` keeps goes to a selector. An attach to an element of the page goes through `useStartOnActivation`: copy `building-ripe-components` → `examples/components/RenameDialog/RenameDialog.tsx`.

---

## COMPONENT-M-JSX-COMPUTES — The JSX computes a value

**Rule source:** building-ripe-components/patterns.md → "JSX compares one value, sets one boolean attribute, and maps a list"
**Severity:** M
**Heuristics:**
```
grep -rnE '\?\s*[^ :.{}?][^{}]*:' src/components --include='*.tsx' | grep -v '__tests__' | grep -v '\.styled\.tsx'        # a ? : in a component file
grep -rnE '&&[^&]*&&|\|\|' src/components --include='*.tsx' | grep -v '__tests__' | grep -v '\.styled\.tsx'              # two comparisons in one condition
grep -rnE '\.(filter|sort|reduce|find|slice)\(' src/components --include='*.tsx' | grep -v '__tests__' | grep -v '\.styled\.tsx'
```
Read each result. A result in the JSX or in a value that the JSX reads is a finding. Then read the return of each component for a `map` whose element is not one component with an id: a list item that reads the store must be its own component.
**False positives:** none.
**Fix template:** Add a selector with a name to `<feature>.selectors.ts`, with its test. The component reads the selector, and the JSX keeps one comparison. For a list, make the item a component that takes the id.

---

## COMPONENT-M-FAT-CHILD-PROP — A child takes a thing, not its id

**Rule source:** building-ripe-components/patterns.md → "A component takes an id, and reads the rest from the store"; building-ripe-store/action-payloads.md → "A payload from a component holds an id, not the thing"
**Severity:** M
**Heuristics:**
```
rg -n 'interface \w+Props' src/components -A 6 --glob 'types.ts'
```
Read each props interface. A prop whose type is an entity of the store is a finding. A prop that the parent computed from the state (`active`, `selected`) is a finding also.
**False positives:** a primitive (`Button`, `Message`) takes the attributes of its element and `children`: it has no id.
**Fix template:** Change the prop to the id. The child reads the thing with a selector that takes the id. Copy `building-ripe-components` → `examples/components/DeviceRow/`.

---

## COMPONENT-M-INLINE-TYPE — A component file declares a type

**Rule source:** building-ripe-components/patterns.md → "Each component is a folder with the same files"
**Severity:** M
**Heuristics:**
```
rg -n '^(export )?(interface|type) ' -g '*.tsx' src/components | rg -v 'styled|__tests__'
```
**False positives:** none. Style files and test files are not in the search.
**Fix template:** Move the type to `types.ts` in the folder of the component, and import it with `import type`.

---

## COMPONENT-M-USEEFFECT-FETCH — An effect of a render asks for data

**Rule source:** building-ripe-components/patterns.md → "A component asks for no data"; building-ripe-store/listeners.md → "A listener asks for the data of a page; a component does not"
**Severity:** H. Reported one time, under `ROUTING-H-COMPONENT-FETCH`. This id stays as the pointer from the components lens, and a result here gets no second card.
**Heuristics:**
```
rg -nU 'useEffect\([^)]+\)\s*=>\s*\{[^}]*(fetch|dispatch\(.*[Ff]etch|api\.|await)' src/components src/hooks
rg -n "from '@/store/[^']+/api" src/components src/hooks
```
**False positives:** `src/hooks/useLocationBridge.ts` — the shipped bridge dispatches `setLocation` from its one effect, and asks for nothing.
**Fix template:** Move the request to a listener entry on `setLocation` that tests the address with `matchPath`. The component reads the status and the data.

---

## COMPONENT-L-HEAVY — A component file is too large

**Rule source:** building-ripe-components/patterns.md → "A component file has two sections: SETUP and RETURN"
**Severity:** L
**Heuristics:**
```
find src/components -name '*.tsx' -not -path '*__tests__*' -not -name '*.styled.tsx' | xargs wc -l | awk '$1 > 150 && $2 != "total"'
grep -rnE '^\s*(function \w+|const \w+ = (async )?\([^)]*\) =>)' src/components --include='*.tsx' | grep -v '__tests__' | grep -v '\.styled\.tsx' | grep -v 'export function'
```
The first search gives each file with more than 150 lines. The second gives each function in a component file that is not the component.
**False positives:** none.
**Fix template:** Read the component. Find the second job by the parts of the JSX. Propose two or three ways to divide it. **Do not divide it automatically**: the owner of the project chooses. A function that computes a value becomes a selector.

---

## COMPONENT-L-RAW-HTML — An HTML tag in the return

**Rule source:** building-ripe-components/styled.md → "The return has only styled elements and components"
**Severity:** L
**Heuristics:**
```
rg -n '<(div|span|p|h[1-6]|ul|ol|li|section|article|header|footer|main|nav|button|input|a|label|form)\b' src/components --glob '!**/__tests__/**' --glob '!*.styled.tsx'
```
**False positives:** none.
**Fix template:** Add a styled element with the name `[Component][Role]` to the style file of the component, and use it in the JSX.

---

## COMPONENT-L-OWN-BUTTON — A component declares a button or a message of its own

**Rule source:** building-ripe-components/patterns.md → "A control that many screens show is one primitive"
**Severity:** L
**Heuristics:**
```
rg -n 'styled\.button\b' src/components --glob '*.styled.tsx' --glob '!src/components/Button/**'
```
**False positives:** a primitive of the project with its own folder under `src/components` and a name that says what the control is.
**Fix template:** Use the shipped `Button`. If the design needs a second kind of button, add a `data-*` attribute to `Button`, or add a primitive in its own folder.

---

## OK — What to report when a check finds nothing

When a check finds nothing in code that could break it, record an OK finding:

- Each child takes an id → "OK — N/N child components take an id"
- Each state value goes to the style as a `data-*` attribute, and no style file has `${` → "OK — 0 `$`-props, 0 classes, 0 `${` in N style files"
- Each word comes from the locale → "OK — 0 words in src/components, no file of text next to a component"
- Each parent lists its children → "OK — no table of components"
- No component file calls a hook that holds a value or runs an effect → "OK — 0 hooks of state or effect in src/components"
- The JSX computes nothing → "OK — 0 `? :`, 0 conditions with two comparisons, 0 list computations in N component files"
