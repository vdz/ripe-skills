# Flow Components — Host, Steps, and the Mount-Once Contract

## When to read this
- Building the host that composes a journey's steps
- Writing a step component (self-gating, screen selection)
- Wiring a step's "start" work (a probe, a test-start) correctly
- Debugging "the step is stuck on loading after Rerun"
- Rendering a sub-flow inside a parent step
- Building the progress header / re-run control
- Giving each step its own URL; wiring browser back/forward

## Contents
- The host is the composition
- Step components: self-gating and `(data) → screen`
- StepViewProps and portability
- Mount-once / start-on-activation
- The two-piece conductor
- Sub-flows are plain composition
- Every step gets a URL — the URL is a projection

This file is the flow-specific layer over [building-ripe-components](../building-ripe-components/SKILL.md). Step components follow the standard anatomy (SETUP → EARLY EXIT → RETURN → HELPERS), use semantic styled components, hold no `useState`, and fetch no data — everything in that skill applies unchanged.

## The Host Is the Composition

`<FlowHost flowId>` is a thin, status-aware wrapper that renders its step children. The journey *file* lists every step as a named component, each told which step it is — that JSX IS the flow's composition (code-composition-over-config, ADR-0001). There is no separate flow-config file, and no `Record<StepId, () => ReactElement>` registry the host indexes into: a registry is a config table in disguise, and the audit flags it (`COMPONENT-M-RENDER-REGISTRY`).

```typescript
// src/components/Troubleshoot/Troubleshoot.tsx
export function Troubleshoot() {
	return (
		<FlowHost flowId={TROUBLESHOOT_FLOW_ID}>
			<ProgressHeader flowId={TROUBLESHOOT_FLOW_ID} />
			<TriageStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.triage} />
			<BatteryStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.battery} />
			<CheckStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.connectivity}>
				<WifiScan flowId={TROUBLESHOOT_FLOW_ID} step={STEP.connectivity} />
			</CheckStep>
			<StorageStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.storage} />
			<CheckStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.update}>
				<FirmwareCheck flowId={TROUBLESHOOT_FLOW_ID} step={STEP.update} />
			</CheckStep>
			<SummaryStep flowId={TROUBLESHOOT_FLOW_ID} step={STEP.summary} />
		</FlowHost>
	);
}
```

A step that stages a library screen — an explainer beat, then the check — is a **host that takes its screen as `children`** (`CheckStep`) and renders it bare once the step is live. A host that draws its own frame over the screen it wraps is a finding (`COMPONENT-M-RENDER-REGISTRY`).

`FlowHost` itself is trivial. It surfaces the flow's status as a `data-status` attribute so the styled wrapper (and a test) can read it, and it renders its children while the run is active or completed:

```typescript
// src/components/FlowHost/FlowHost.tsx
export function FlowHost({ flowId, children }: FlowHostProps) {
	// ═══ SETUP ═══
	const { status } = useFlow(flowId);
	const shown = status === 'active' || status === 'completed';

	// ═══ RETURN ═══
	return <FlowHostWrapper data-status={status}>{shown && children}</FlowHostWrapper>;
}
```

**A cancelled run shows no step.** A cancelled flow keeps its `currentStep`, so without this gate its last step stays on screen, and it shows again for one render when the user presses Forward into one of the run's old history entries. A completed run still renders: its terminal step is the result. What the cancelled address shows is the journey's own decision; it is never a step.

```typescript
// src/components/FlowHost/FlowHost.styled.tsx
/** Step viewport: step screens render absolutely inside it, below the journey chrome. */
export const FlowHostWrapper = styled.div`
	position: relative;
	flex-grow: 1;
	width: 100%;
`;
```

This wrapper styles nothing by status — the attribute is there for tests and for a host that wants to. When one does, the variant is an attribute selector, never an interpolation:

```typescript
&[data-status="completed"] { opacity: 0.6; }
```

**The host does not iterate, route, or choose a step.** It renders every step or none; each step decides for itself whether it's visible. Adding a step = add it to the flow's `steps` in `flows.reducer.ts` + drop its component into the journey JSX. The host does not grow logic.

## Step Components: Self-Gating and `(data) → screen`

Two rules define a step component:

**1. It self-gates.** It reads `useFlowStep(flowId, stepId).isActive` and returns `null` when it isn't the current step. This is the standard early-exit guard — nothing flow-specific except what it gates on.

**2. It is a `(step-data) → screen` function.** Within one active step, the component renders whichever *screen* fits the step's data. The engine never models screens; the component does, delegating the choice to a pure util.

```typescript
// src/components/BatteryStep/BatteryStep.tsx
import { BatteryStepWrapper, BatteryStepTitle, BatteryStepActions, BatteryStepButton } from './BatteryStep.styled';

export function BatteryStep({ flowId, step }: StepViewProps) {
	// ═══ SETUP ═══
	const { isActive, data, setData } = useFlowStep(flowId, step);
	const screen = batteryScreen(data);

	// ═══ EARLY EXIT ═══ — self-gate, then pick the screen
	if (!isActive) return null;
	if (screen === 'passed') return <OutcomePanel title={text.battery.passedTitle} /* … */ />;
	if (screen === 'replace') return <OutcomePanel title={text.battery.replaceTitle} /* … */ />;

	// ═══ RETURN ═══ — the 'test' screen
	return (
		<BatteryStepWrapper data-testid="battery-step">
			<BatteryStepTitle data-testid="battery-step-title">{text.battery.title}</BatteryStepTitle>
			<BatteryStepActions data-testid="battery-step-actions">
				<BatteryStepButton data-intent="primary" onClick={() => setData({ ok: true })}>{text.battery.ok}</BatteryStepButton>
				<BatteryStepButton data-intent="secondary" onClick={() => setData({ ok: false })}>{text.battery.failed}</BatteryStepButton>
			</BatteryStepActions>
		</BatteryStepWrapper>
	);
}
```

```typescript
// src/components/BatteryStep/BatteryStep.styled.tsx
import styled from 'styled-components';

export const BatteryStepWrapper = styled.section`display: grid; gap: var(--space-16);`;
export const BatteryStepTitle = styled.h2`font-family: var(--font-body);`;
export const BatteryStepActions = styled.div`display: flex; gap: var(--space-8);`;
export const BatteryStepButton = styled.button`
	background: var(--color-surface);
	color: var(--color-ink);
	&[data-intent="primary"] { background: var(--color-action); color: var(--color-on-action); }
`;
```

`batteryScreen(data)` is a pure util in `lib/utils/troubleshoot/` (see [creating-a-flow.md → Step 2](creating-a-flow.md#step-2-the-decision-utils--pure-functions-in-libutilsfeature)) — screen selection is a decision, so it stays out of the JSX and out of the store. Copy is `text.*` from the locale; the button variant is a `data-intent` attribute the styled file selects on (`&[data-intent="primary"]`), never a class string — see [building-ripe-components → styled.md](../building-ripe-components/styled.md#variants-are-data--attributes).

### The two binding hooks

Every step component uses one of two hooks from the engine:

- **`useFlow(flowId)`** — the nav view-model + drivers: `{ currentStep, status, stepIndex, total, isFirst, isLast, start, next, back, goTo, cancel }`. Used by the host, the progress header, and the summary. `goTo` is for the conductor's own controls (a progress header re-entering a visited step); a step component never calls it with a destination it picked.
- **`useFlowStep(flowId, stepId)`** — step-scoped sugar with `flowId` and `stepId` baked in: `{ isActive, data, setData, next, back }`. `data`/`setData` use the *generic engine bag*; a feature flow with R2 reads its own branch/selectors instead of the generic `data`.

`next`/`back` are for a plain linear step with nothing else to do. A button whose tap has consequences beyond moving — work to abort, a reason to record, a destination the brain must weigh — dispatches a domain-named interaction action instead (`updateSkipRequested`), and a step-guarded listener settles state and dispatches `flowNext` ([the-brain-listener.md → Trigger A′](the-brain-listener.md#the-linear-default-and-the-two-ways-to-advance)). A step component never names a destination: no `flowSetCurrent`, no `flowGoto` with a step it picked.

## StepViewProps and Portability

A step receives its **identity** — which flow, which step — explicitly from the composing journey; it does not discover either. The default shape is `{ flowId, step }`, declared once in the journey folder and reused by every step:

```typescript
// src/components/JourneyStep/types.ts
export interface StepViewProps {
	/** Identifies the flow instance the step reads and drives. */
	flowId: string;
	/** The step this view self-gates on and writes intake under. */
	step: string;
}

// a host that stages a library screen takes it as children
export interface CheckStepProps extends StepViewProps {
	/** The check's own screen, rendered bare once the step is live. */
	children: ReactNode;
}
```

Passing `step` is what makes one component journey-portable: the camera check renders at `cameraBack` and `cameraFront` from one file. A step component's props stop at identity — a timeout, a skip flag, a threshold is a **parameter**, declared on the check's record in the diagnostics reducer's defaults and selected by step id (`selectCameraParams(state, step)`), never threaded through props (`COMPONENT-M-PARAM-PROP`; see [building-ripe-components → Props Are Identity](../building-ripe-components/SKILL.md#props-are-identity-parameters-come-from-the-branchs-defaults)). `[contract-only]` A one-off demo can bake the step id into each component (`useFlowStep(flowId, 'battery')`) with a bare `{ flowId }`, but a shared check needs `step`.

## Mount-Once / Start-on-Activation

*The subtlest correctness contract in the whole model (ADR-0007). Read it before wiring any "start" work into a component.*

**All step components mount once and stay mounted for the run's life.** They are all children of `<FlowHost>`, rendered from `flowStart` until the run is cancelled or a new one starts. A step self-gates with `if (!isActive) return null`, which **blanks output but does not unmount**. So a step's lifecycle is: *mount once*, then `isActive` toggles `true`/`false` — possibly many times, e.g. on retry re-entry.

Therefore **"start" work — fire a probe, dispatch a test-start — must run on the `false → true` activation, never in a bare mount effect.**

**Start work belongs in the entry listener.** The brain's `isAnyOf(flowStart, flowSetCurrent)` listener holds no latch, so it is idempotent and re-entrant by construction: it overwrites the step's data. A component stays dumb: it renders state and dispatches what happened. See [the-brain-listener.md → async intake on entry](the-brain-listener.md#async-intake-on-entry).

**The one exception: a check that cannot begin until its element is on screen.** Some browser APIs work only against a rendered element: a camera preview needs its `<video>`, a touch or drawing check needs its surface, a measurement needs a laid-out node. A listener has no element to hand them, so the component starts the work when the step activates. The check decides this, not convenience. The test is whether the check can run with nothing rendered: if it can (a network probe, a storage read, a permission query), it starts in the entry listener; only if it cannot does the component start it.

When the exception applies, the component takes on the start and nothing else. It binds the API to its element and dispatches what happened as named actions (`cameraPreviewStarted`, `cameraPreviewFailed`); the listener records the result, decides and advances exactly as it does for any other step. The component never reads a result to choose what comes next.

The start uses a latch (`[contract-only]`, a start-latch hook), and the latch must **re-arm on deactivation**, in the `[active]` effect's cleanup, not on unmount.

```typescript
// [contract-only] the shape — re-arm on the active→inactive edge, not on unmount
useEffect(() => {
	if (!active) return;
	if (started.current) return;
	started.current = true;
	onStart();
	return () => { started.current = false; }; // ← re-arm HERE (deactivation), not in a []-deps unmount
}, [active]);
```

> **The headline bug this prevents.** A storage step whose start-latch re-arms only in a `[]`-deps *unmount* cleanup hangs on "Reading…" after a rescan — that cleanup never fires mid-journey, because the step stays mounted, so the second activation never re-fires `onStart`. **This is invisible to isolated unit tests** (which DO unmount between cases); only an end-to-end re-entry test reproduces it. Keep re-entry coverage — it is the only guard on this contract (see [flow-tests.md](flow-tests.md)). Also: this latch does not dedupe React StrictMode's double-invoke, so a side-effecting `onStart` must be idempotent or carry its own guard.

The rule in one line: **entry effects must be idempotent, because a step is re-entered while still mounted.**

## The Two-Piece Conductor

A journey's chrome — the progress label, the back button, the re-run control — is **two pieces, not a controller**:

1. **A once-rendered generic header** (`ProgressHeader`) that reads `useFlow` and dispatches the drivers. It shows position and offers back/cancel/re-run:

```typescript
// src/components/ProgressHeader/ProgressHeader.tsx
export function ProgressHeader({ flowId }: ProgressHeaderProps) {
	const { currentStep, stepIndex, total, isFirst, status, back, cancel } = useFlow(flowId);
	if (!currentStep) return null;
	const label = progressLabel(status, stepIndex, total, currentStep);
	return (
		<ProgressHeaderWrapper data-testid="progress-header">
			<ProgressHeaderLabel data-testid="progress-header-label">{label}</ProgressHeaderLabel>
			<ProgressHeaderActions data-testid="progress-header-actions">
				<ProgressHeaderBackButton disabled={isFirst} onClick={() => back()}>{text.progress.back}</ProgressHeaderBackButton>
				{status === 'active' && <ProgressHeaderCancelButton onClick={() => cancel()}>{text.progress.cancel}</ProgressHeaderCancelButton>}
			</ProgressHeaderActions>
		</ProgressHeaderWrapper>
	);
}

// ═══ HELPERS ═══
function progressLabel(status: FlowStatus, stepIndex: number, total: number, currentStep: string): string {
	if (status === 'completed') return text.progress.completed;
	if (status === 'cancelled') return text.progress.cancelled;
	return fill(text.progress.stepOf, { current: stepIndex + 1, total, step: currentStep });
}
```

The disabled state is the native `:disabled`, not a `className`; copy is `text.*` with `fill()` for the template.

2. **The per-journey host** listing the named steps (above).

The header reads `status` for its label — never the presence of `currentStep`, because a completed flow still has one set (see the SKILL's gotcha). A header can also offer a re-run control: it dispatches the feature's `rerun`, which the brain composes into `flowStart` (replay all) or `flowSetCurrent` (re-enter one) — no new engine action ([the-brain-listener.md → retry is re-entry](the-brain-listener.md#retry-is-re-entry)). `[contract-only]` How a generic, `flowId`-only header reaches a feature's own `rerun` action is not specified here.

## Sub-flows Are Plain Composition

A sub-flow is a second, independent, seeded flow — its own entry in `flows.reducer.ts`, listener (brain), and step components. There is **no nesting primitive**. A parent step launches it and renders its host inline:

```typescript
// src/components/Troubleshoot/StorageStep.tsx (excerpt)
if (cleanupActive) {
	return (
		<StorageStepWrapper data-testid="storage-step">
			<StorageStepTitle data-testid="storage-step-title">{text.storage.cleaningTitle}</StorageStepTitle>
			<FlowHost flowId="cleanup"><CleanupSteps flowId="cleanup" /></FlowHost>
		</StorageStepWrapper>
	);
}
// … the default screen offers "Clean up", which dispatches flowStart({ flowId: 'cleanup' }):
<StorageStepButton data-intent="primary" onClick={() => dispatch(flowStart({ flowId: 'cleanup' }))}>{text.storage.cleanUp}</StorageStepButton>
```

- **Parent → child:** the parent step dispatches `flowStart({ flowId: 'cleanup' })` and renders `<FlowHost flowId="cleanup">` inline while the child is active (gated on `selectFlowStatus(state, 'cleanup') === 'active'`).
- **Child → parent:** the *parent brain* resumes on the child's `flowDone` (see [the-brain-listener.md → sub-flow resume](the-brain-listener.md#sub-flow-resume-on-the-childs-flowdone)).

The child is just another flow rendered in a different place. It needs no R2 — its result lives in its own R1 step data, which the parent brain reads.

> **Scope note.** The engine is `flowId`-keyed and runs any number of flows; the reference app simply doesn't exercise concurrent *unrelated* flows or deeper nesting. Don't design for them until the project actually needs them.

## Every Step Gets a URL — the URL Is a Projection

*The default for any routed flow: every screen / step / logical location has its own URL.*

Three rules make per-step URLs safe:

1. **One pure format, both directions.** One file holds the function that makes a path from flow state and the function that reads a path back — `/troubleshoot/<step>`, `/troubleshoot/result` when completed, `/troubleshoot/cancelled`. With one format, back and forward are mechanical.

```typescript
// src/lib/utils/troubleshoot/journeyPath.ts — the one format: flow state → URL, and URL → what it names
import type { FlowInstance } from '@/store/flows/types';

const ROOT = '/troubleshoot';

export const troubleshootPath = (flow: FlowInstance): string => {
	if (flow.status === 'completed') return `${ROOT}/result`;      // read status, never currentStep, for "done"
	if (flow.status === 'cancelled') return `${ROOT}/cancelled`;
	if (!flow.currentStep) return ROOT;                           // idle: the address listener starts it
	return `${ROOT}/${flow.currentStep}`;
};

/** `null`: not this journey's address. `step: null`: this journey, no step named. `entry`: the journey's root address. */
export const matchTroubleshootPath = (pathname: string, steps: string[]): { step: string | null; entry: boolean } | null => {
	if (pathname !== ROOT && !pathname.startsWith(`${ROOT}/`)) return null;
	const segment = pathname.slice(ROOT.length + 1);
	return { step: steps.includes(segment) ? segment : null, entry: pathname === ROOT };
};
```

2. **The URL is a one-way *projection* of flow state — never a second source of truth.** The routes are cosmetic: every journey route renders the same journey component, and *flow state, not the route match, decides which screen shows*. A step component never reads the step from `useParams`.
3. **Listeners keep the two in step; no component does.** The app has one hook that touches the address: the bridge effect in `App.tsx` that dispatches `setLocation`. The feature's brain treats that action as what the user asked for. It starts the flow, or dispatches `flowGoto` for the step the address names, and the brain decides. A second listener writes the address when the flow moves. The URL never writes `currentStep`: `flowSetCurrent` has the last word, and an address the brain refuses goes back to the step that was set.

The two listeners and the `flowGoto` case are in [the-brain-listener.md → the address listeners](the-brain-listener.md#a-routed-flow-the-two-address-listeners).

What this leaves for the components:

- **No sync hook.** A `useJourneyUrl` hook, a `useEffect` on `useLocation()`, a `popstate` handler, `useNavigationType()`: each one is the brain's job done in the view, and an audit finding (`FLOWS-H-URL-SYNC-IN-COMPONENT`).
- **A step button dispatches an intent, never a navigation.** Next is `next()` or a domain action, not `navigate('/troubleshoot/battery')`. The address follows the flow.
- **The journey's Back button dispatches `back()`, never `navigate(-1)`.** The brain decides the step, and the address listener then goes back in history when the entry behind shows that step. So the in-app Back and the browser's Back end in the same place ([the-brain-listener.md → back navigation](the-brain-listener.md#back-navigation-the-journeys-history-record)).
- **A link into the journey from another screen is an ordinary link** to the journey's root path. The address listener does the rest.
