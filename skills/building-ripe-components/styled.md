# The Style File of a Component

## When to read this

- A component needs a styled element, or a styled element needs a name.
- A style needs a colour, a space or a text size.
- An element must look different for a state: selected, online, loading.
- A style needs a value that the component computes from the state, such as a width in percent.
- The app needs a theme, or the tokens of a client.

## Rules

### Each styled element is named `[Component][Role]`

**Why:** a styled element comes into the component file as a plain import. A name such as `Header` is in many files. A name with the component first is in one, and a search for it finds one declaration.
**Rule:** each export of `<Component>.styled.tsx` starts with the name of the component, then says what the element is: `DeviceRowName`, `DevicesPageSearch`. The second part says what the element is for the user, and not how it looks: `DevicePageRename`, and not `DevicePagePrimaryButton`. A primitive keeps its own name: `Button`, `Message`.
**Check:** `ORG-L-NAMING`
**Code:** `examples/components/DeviceRow/DeviceRow.styled.tsx`.

### The return has only styled elements and components

**Why:** see why 3. A tag with a class says how the screen is made. A name says what the part is.
**Rule:** the JSX of a component has no HTML tag and no `className`. Each element is an export of the style file, a primitive or a child component. All styles are in style files made with `styled-components`.
**Check:** `COMPONENT-L-RAW-HTML`, `COMPONENT-H-TRANSIENT-PROP`
**Code:** `examples/components/DevicesPage/DevicesPage.tsx` with `DevicesPage.styled.tsx`.

### A style reads a token for each colour, space and text size

**Why:** see why 5. A value in a style file is a value that a theme or a client cannot change.
**Rule:** a style file names no colour. It reads `var(--color-ink)`, `var(--space-16)`, `var(--text-16)`: the roles of `src/assets/styles/tokens.css`. When the design needs a value that has no token, add the token to `tokens.css` first. The app has no theme object in JavaScript and no `ThemeProvider`.
**Check:** `COMPONENT-H-STYLED-INTERPOLATION` — the search for `ThemeProvider`; `ripe-init` → `files/assets/styles/__tests__/tokens.test.ts` — "reads only tokens the foundation declares".
**Code:** `files/components/Button/Button.styled.tsx`; `ripe-init` → `files/assets/styles/tokens.css`.

### `tokens.css` declares each token and the order of the layers

**Why:** the first style sheet that names a layer sets its place. The app reads `tokens.css` before `styled-components` adds a rule, so the order is always the same.
**Rule:** `tokens.css` starts with the one statement of the order: `@layer reset, tokens, base, client, theme;`. It declares each token on `:root` in the `tokens` layer: first the values of the design under their own names, then the roles that the components read. `GlobalStyle` imports `tokens.css` before each other style sheet, and it holds the reset and the base rules, each in its layer. The style of a component is in no layer, so it wins over each layer.
**Check:** `ripe-init` → `files/assets/styles/__tests__/tokens.test.ts` — "states the layer order once, as the first rule of tokens.css", "has GlobalStyle import tokens.css before any other stylesheet".
**Code:** `ripe-init` → `files/assets/styles/tokens.css`; `files/components/GlobalStyle/GlobalStyle.tsx`.

### A client or a theme only declares tokens again

**Why:** a token that only an overlay declares is a token that no component reads.
**Rule:** the tokens of a client are `src/assets/styles/clients/<name>.css`, in the `client` layer. The tokens of a theme are `src/assets/styles/themes/<name>.css`, in the `theme` layer, under the class `.theme-<name>`. Each of the two files declares only tokens that `tokens.css` has. `GlobalStyle` imports each of them after `tokens.css`.
**Check:** `ripe-init` → `files/assets/styles/__tests__/tokens.test.ts` — "lets a client or theme overlay redeclare only foundation tokens".
**Code:** no overlay file is shipped. The test above is shipped, and it reads each file of the two folders.

### The theme is a value of the store, and a class on the root of the app

**Why:** see why 2. A class that a component writes on `<html>` is a value that no selector reads and no snapshot holds.
**Rule:** the theme is `ui.theme`. A selector gives the class `theme-<name>`, and the `App` component puts it on its root element. The user changes the theme with one action. No code writes to `document.documentElement`.
**Check:** `building-ripe-store` → `examples/store/ui/__tests__/ui.reducer.test.ts` — the test of `themeChanged`.
**Code:** `building-ripe-store` → `examples/store/ui/ui.selectors.ts` — `selectThemeClassName`; `examples/store/ui/ui.actions.ts` — `themeChanged`.

### A `data-*` attribute shows a state value, for the style and for the test

**Why:** see why 5. The attribute is on the page, so the style branches on it, a test reads it, and the developer tools show it. A prop of a styled element is a function that a reader must run.
**Rule:** the component puts the value on the element that it changes: `data-online={online}`, `data-status={status}`. The style file branches with an attribute selector on that same element: `&[data-online="true"]`. A selector on a parent that styles a child is not permitted. React writes a boolean as `"true"` or `"false"`, and the selector names the value. Where HTML has the state, use it: `disabled`, `:checked`. A styled element takes no prop for a style (`$active`, `$size`), and no code builds a `className`.
**Check:** `COMPONENT-H-TRANSIENT-PROP`; `examples/components/DeviceRow/__tests__/DeviceRow.test.tsx` — the test reads `data-online`.
**Code:** `examples/components/DeviceRow/DeviceRow.tsx` with `DeviceRow.styled.tsx`; `building-ripe-flows` → `examples/components/PhotoStep/PhotoStep.tsx` — `data-preview`.

### A value with no fixed set of names is a `--_` local property

**Why:** a percent or a count has no list of names for an attribute selector. An interpolation would make a new class for each value.
**Rule:** the component sets one inline `style` on the element, with a property whose name starts with `--_`. The object has the type `LocalProperties`, and its value comes from a selector. The style file reads the property: `width: var(--_percent)`. A `--_` name is not a token, and `tokens.css` does not declare it.
**Check:** `COMPONENT-H-STYLED-INTERPOLATION`; `ripe-init` → `files/assets/styles/__tests__/tokens.test.ts` — "sets every --_ local property a styled file reads".
**Code:** `examples/components/DeviceRow/DeviceRow.tsx` and `DeviceRow.styled.tsx` — the dot reads `--_seen`, which the row sets from `selectSeenOpacity`; `ripe-init` → `files/assets/styles/localProperties.ts`.

### A style file has no `${`

**Why:** see why 5. An attribute selector and a property are one style sheet for each state of the element. An interpolation is a function for each render, and the developer tools show its result as a class with no name.
**Rule:** no `.styled.tsx` file has `${`. A state with a fixed set of names is a `data-*` attribute. Any other value is a `--_` local property. A colour, a space or a text size is a token.
**Check:** `COMPONENT-H-STYLED-INTERPOLATION`
**Code:** each `.styled.tsx` file of `examples/components/`.

### An element that the user can tap shows a pointer

**Why:** an element that dispatches on a tap must look as if it does.
**Rule:** the style of each element with an `onClick` has `cursor: pointer`. The shipped `Button` has it.
**Check:** `COMPONENT-H-NO-HANDLER` — read the style of each result.
**Code:** `files/components/Button/Button.styled.tsx`.

## Next

- The component file: [patterns.md](patterns.md).
- The test reads the `data-*` attributes: [building-ripe-tests → component-tests.md](../building-ripe-tests/component-tests.md#a-component-test-reads-a-state-value-from-a-data--attribute).
