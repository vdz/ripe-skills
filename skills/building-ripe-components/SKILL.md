---
name: building-ripe-components
description: Creates and modifies React components following The Ripe Method architecture. Use when creating new components, editing existing components, or adding UI features. Covers component anatomy, types, styled components, and file structure. For full features, pair with building-ripe-store for state and building-ripe-routing for navigation.
---

# Building Ripe Components

A component shows the state and sends an action. It reads each value with a selector, and it dispatches one action for each tap. It holds no data, it decides nothing, and it starts no work. The store holds the data, and a listener decides.

## How to use this skill

The skill has three kinds of content.

| Content | Where | What to do |
|---|---|---|
| A rule | The guides. Each rule has a **Why**, a **Rule**, a **Check** and a **Code** line. | Obey it. A rule changes only with a decision of the owner. |
| Shipped code | `files/`: the primitives `Button` and `Message`, and the hook `useStartOnActivation`. | `ripe-init` copies them to `src/`. Use them with no change. |
| An example | `examples/components/`: the components of the `devices` pages, each with its test. | Copy the nearest one. Change only the names, the selectors and the actions. |

Where the guides say nothing, the choice is the builder's.

**The nuance mark.** A component can need a construct that the examples do not use: a hook that is not shipped, a cast, a timer, a lint or type suppression. Put `// NUANCED: <reason>` on the line immediately before it, and report it to the owner. The rule and the list of constructs are in [building-ripe-store → SKILL.md](../building-ripe-store/SKILL.md#how-to-use-this-skill).

## The whys

1. **A decision in a component has no reader and no test.** A listener cannot read it, and only a render test can reach it. A decision in a listener or in a selector has a test with no screen.
2. **Each value on the screen has one source: the store.** A value that a component holds is not there for a second feature, for the snapshot of local persistence or for the developer tools. It goes away when the component leaves the page.
3. **The return of a component is the map of its screen.** A reader sees what the screen has, in order, with names that say what each part is. A table of components, or a computation in the JSX, hides the map.
4. **Each component has the same files in the same place.** A reader finds the style, the type and the test of a component with no search.
5. **A style file is plain CSS.** Each state that an element can have is a selector in the file, and each value is a token. The file reads the same in the editor and in the developer tools.

## The files

```
src/components/<Name>/<Name>.tsx            the component: SETUP, then RETURN
src/components/<Name>/<Name>.styled.tsx     its styled elements
src/components/<Name>/index.ts              one line: the re-export
src/components/<Name>/types.ts              only when the component owns a type
src/components/<Name>/__tests__/<Name>.test.tsx
src/components/Button/, Message/            shipped: the two primitives
src/hooks/useStartOnActivation.ts           shipped: the one hook for an attach to the DOM
src/assets/styles/tokens.css                from ripe-init: each token
src/assets/styles/localProperties.ts        from ripe-init: the type of an inline `--_name` property
src/assets/locales/en.ts                    from ripe-init: each word that a screen shows
```

## The examples

The components of the two `devices` pages are in `examples/components/`. They read the `devices` and `ui` branches of `building-ripe-store`. Each one has its test in its `__tests__/` folder.

| Example | Shows |
|---|---|
| `DevicesPage/` | A page with a list. The exits for loading, failed and empty. A typed text field whose value is in the store. |
| `DeviceRow/` | A list item that takes an id and reads the rest. A link. A `data-*` attribute that shows a state value. A `--_` local property. |
| `DevicePage/` | A page that reads the id that the address names from the state. A tap that dispatches one action. |
| `RenameDialog/` | A dialog that is open while the state says so. A draft in the store. An element that opens as a modal through the shipped hook. |

The service module of the dialog is `examples/lib/modules/modal/`. The components of a journey are in `building-ripe-flows` → `examples/components/`: [flow-components.md](../building-ripe-flows/flow-components.md).

## What to read

| The task | Guide |
|---|---|
| Make a component; show a state; send an action; render a list; attach to the DOM | [patterns.md](patterns.md) |
| Name a styled element; use a token; show a state value in the style; add a theme | [styled.md](styled.md) |

## The other Ripe skills

- `ripe-init` — writes the tokens, `GlobalStyle`, the locale and the `App` component, and copies the shipped code of this skill.
- `building-ripe-store` — the selectors that a component reads and the actions that it dispatches.
- `building-ripe-routing` — a component navigates only on a tap, and reads the address from the state: [navigation.md](../building-ripe-routing/navigation.md).
- `building-ripe-flows` — the rules that a step of a journey adds: [flow-components.md](../building-ripe-flows/flow-components.md).
- `building-ripe-tests` — the two kinds of component test: [component-tests.md](../building-ripe-tests/component-tests.md).
- `ripe-audit` — `checklists/components.md` holds the `COMPONENT-*` checks that the **Check** lines name.

## Proven on

React 18 and 19, React Router 6 and 7 (`react-router-dom`), Redux Toolkit 2, React Redux 9, styled-components 6. Each example is type-checked, linted and tested in the proof app of this package.
