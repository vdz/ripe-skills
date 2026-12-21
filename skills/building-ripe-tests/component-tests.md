# Component Tests

## When to read this

- A component needs its first test.
- A test must assert the action that a tap dispatches.
- A test must assert what a component shows for a state.
- A journey needs a test that walks its steps on the screen.

A component test has one of two kinds. A plain component test renders one component and stops at the dispatch. A journey test renders the journey and walks its steps with the real listeners. The general rules of a test, such as the harness, the mocks and the waits, are in [writing-a-test.md](writing-a-test.md).

## Rules

### Only a `.tsx` test file has the jsdom line

**Why:** a test that renders needs a page, and a test that does not render is faster with no page.
**Rule:** the first line of each `.tsx` test file is `// @vitest-environment jsdom`. A `.ts` test file has no environment line. The `afterEach` of each `.tsx` test file calls `cleanup`.
**Check:** `TEST-L-JSDOM-OUTSIDE-TSX`; `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — the first line and `afterEach(cleanup)`.
**Code:** `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — the lines before the helper `show`.

### A component test renders over the harness store, and gives the state with `preloadedState`

**Why:** see why 1. A component reads the state with the selectors of the app. A test that gives props or a mocked selector proves a different component.
**Rule:** the test makes the store with `makeTestHarness(listeners, { preloadedState })` and renders the component inside `<Provider store={harness.store}>`. The state of a journey step comes from `flowsWith`: [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md#a-test-that-starts-in-the-middle-of-a-run-uses-flowswith). A helper of the test file renders and returns the harness. A change of the state after the render is a dispatch inside `act`.
**Check:** `TEST-M-HAND-ROLLED-STORE`; `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — "the preview is taken off the video when the run leaves the step".
**Code:** `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — the helper `show`.

### A component test finds an element with `getByTestId`, and taps with `fireEvent`

**Why:** a `data-testid` stays the same when the text, the language or the markup changes. One tap is one event, and the component sends one action for it.
**Rule:** each element that a test finds has a `data-testid` with the name of the component in kebab case and the part: `photo-step-take`. The test finds it with `screen.getByTestId`, and asserts that it is not there with `screen.queryByTestId(...)` and `.not.toBeInTheDocument()`. A tap is `fireEvent.click(...)`. The test does not use `@testing-library/user-event`.
**Check:** `TEST-L-USER-EVENT`; `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — `"Take photo" dispatches the one named request`.
**Code:** `building-ripe-flows` → `examples/components/UpdateStep/__tests__/UpdateStep.test.tsx`.

### A component test reads a state value from a `data-*` attribute

**Why:** a `data-*` attribute shows a state value for the style and for the test. The test reads the value that the component shows, and not a class name or a style.
**Rule:** a component puts each state value that its style needs on a `data-*` attribute: [building-ripe-components → styled.md](../building-ripe-components/styled.md#a-data--attribute-shows-a-state-value-for-the-style-and-for-the-test). The test asserts the value with `toHaveAttribute('data-<name>', '<value>')`. The test does not assert a class name or a style.
**Check:** `building-ripe-flows` → `examples/components/TriageStep/__tests__/TriageStep.test.tsx` — "marks the symptom of the last run, and no other".
**Code:** `building-ripe-flows` → `examples/components/BatteryStep/__tests__/BatteryStep.test.tsx` — `data-screen`.

### A plain component test stops at the dispatch, and is next to its component

**Why:** see why 1. The component only shows the state and sends an action. The listener decides what the action does, and the listener test proves it.
**Rule:** the test is `src/components/<Component>/__tests__/<Component>.test.tsx`. Its harness has no listeners. For each tap, the test asserts the whole list of dispatched actions: `expect(harness.dispatched).toEqual([<action>])`. For each state, the test asserts what the component shows. A journey step test has the same form: [building-ripe-flows → flow-tests.md](../building-ripe-flows/flow-tests.md#a-step-component-test-asserts-one-action-for-each-tap).
**Check:** `building-ripe-flows` → `examples/components/CameraPermissionStep/__tests__/CameraPermissionStep.test.tsx` — `a blocked gate shows "Check again", and the tap dispatches the one named request`.
**Code:** `building-ripe-components` → `examples/components/DevicePage/__tests__/DevicePage.test.tsx`; `examples/components/DevicesPage/__tests__/DevicesPage.test.tsx`.

### A journey test walks the steps with the real listeners, in one file for each journey

**Why:** see why 1. The steps, the brain and the engine work together only on the screen. A test of each part alone passes while the user cannot go from one step to the next.
**Rule:** the file is `src/components/__tests__/<journey>.test.tsx`. It has one walk: a `describe` with the name of the journey component and one `it`. The harness has the real listener arrays of the journey and of its children. The test mocks only the `api/` files, the monitoring module and the service module that a step attaches. Each tap and its wait are in one `act`: `await act(async () => { fireEvent.click(...); await settle(); })`. After each tap, the test asserts the step that shows and the step that does not show.
**Check:** `building-ripe-flows` → `examples/components/__tests__/troubleshootJourney.test.tsx` — "walks the storage path through the cleanup child flow to the summary".
**Code:** `building-ripe-flows` → `examples/components/__tests__/captureJourney.test.tsx` — "walks the journey from the first step to the result".

### A component test replaces the service module that the component attaches to the page

**Why:** see why 2. A component that attaches a device to an element calls a service module, and the test environment has no device.
**Rule:** the component gives the function of the service module to the shipped hook `useStartOnActivation`: [building-ripe-components → patterns.md](../building-ripe-components/patterns.md#an-attach-to-the-dom-goes-through-a-shipped-hook). The test mocks that module with `vi.mock('@/lib/modules/<module>', () => ({ <name>: vi.fn() }))`, gives the detach function with `mockReturnValue`, and asserts the element that the component attached and the detach when the step goes.
**Check:** `TEST-M-MOCK-INSIDE-APP`; `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — "the open camera is attached to the video one time".
**Code:** `building-ripe-flows` → `examples/components/PhotoStep/__tests__/PhotoStep.test.tsx` — the mock of `@/lib/modules/camera`, and "the preview is taken off the video when the run leaves the step".
