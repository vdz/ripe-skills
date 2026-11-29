# The Flow Engine — Files to Copy

## When to read this
- The app has no `src/store/flows/` yet and you are adding its first journey
- You need the exact name of an engine action, selector, status or hook
- A journey must survive a refresh

## Contents
- Copy, do not rewrite
- The six files
- Surviving a refresh

## Copy, Do Not Rewrite

The engine is six small files. An app that uses flows copies them once into `src/store/flows/`, as they are below, and replaces the sample `cleanup` entry in `initialState` (its key in `items` and its entry in `byId`) with its own flows. Do not write an engine from the description in SKILL.md and do not rename anything: the other reference files, the tests and `ripe-audit` all use these names (`selectCurrentStep`, `'completed'`, `flowSetCurrent`).

After the copy, a feature edits the engine in one place only: it adds its flow to `initialState` in `flows.reducer.ts`. An app with no journeys does not have this folder; `ripe-init` does not create it.

## The Six Files

### `src/store/flows/types.ts`

```typescript
export type FlowStatus = 'idle' | 'active' | 'completed' | 'cancelled';

/** One declared journey. Navigation state and step-scoped intake, nothing else. */
export interface FlowInstance {
	/** Where the journey is in its life. */
	status: FlowStatus;
	/** Ordered milestone ids. */
	steps: string[];
	/** Written only by flowStart's reset and by flowSetCurrent. */
	currentStep: string | null;
	/** Step-scoped intake (R1), keyed by step id. */
	data: Record<string, Record<string, unknown>>;
}

export interface FlowsState {
	/** The key of each declared flow, in declaration order. */
	items: string[];
	/** Each declared flow by id. */
	byId: Record<string, FlowInstance>;
}

export interface FlowIdPayload {
	/** The flow the action is for. */
	flowId: string;
}

export interface FlowSetCurrentPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step to make current. */
	step: string;
}

export interface FlowGotoPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step the customer asked for; the brain decides whether to go. */
	step: string;
}

export interface SetStepDataPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step whose intake changes; defaults to the current step. */
	step?: string;
	/** Fields merged into that step's intake. */
	patch: Record<string, unknown>;
}
```

### `src/store/flows/flows.actions.ts`

```typescript
import { createAction } from '@reduxjs/toolkit';
import type { FlowGotoPayload, FlowIdPayload, FlowSetCurrentPayload, SetStepDataPayload } from './types';

// Reducer-backed
export const flowStart = createAction<FlowIdPayload>('flows/start');
export const flowSetCurrent = createAction<FlowSetCurrentPayload>('flows/setCurrent'); // the only writer of currentStep
export const setStepData = createAction<SetStepDataPayload>('flows/setStepData');
export const flowDone = createAction<FlowIdPayload>('flows/done');
export const flowCancel = createAction<FlowIdPayload>('flows/cancel');

// Intents: no reducer. The feature's listener reacts and commits with flowSetCurrent.
export const flowNext = createAction<FlowIdPayload>('flows/next');
export const flowBack = createAction<FlowIdPayload>('flows/back');
export const flowGoto = createAction<FlowGotoPayload>('flows/goto');
```

### `src/store/flows/flows.helpers.ts`

```typescript
import type { FlowInstance } from './types';

/** Declaration guard: a repeated step id fails at module load, in the first test. */
export function uniqueSteps(steps: string[]): string[] {
	const seen = new Set<string>();
	for (const step of steps) {
		if (seen.has(step)) throw new Error(`Flow declares the step "${step}" twice`);
		seen.add(step);
	}
	return steps;
}

export function stepIndex(flow: FlowInstance): number {
	return flow.currentStep ? flow.steps.indexOf(flow.currentStep) : -1;
}

export function nextStep(flow: FlowInstance): string | null {
	return flow.steps[stepIndex(flow) + 1] ?? null;
}

export function prevStep(flow: FlowInstance): string | null {
	const index = stepIndex(flow);
	return index > 0 ? flow.steps[index - 1] : null;
}
```

### `src/store/flows/flows.reducer.ts`

```typescript
import { createReducer } from '@reduxjs/toolkit';
import { flowCancel, flowDone, flowSetCurrent, flowStart, setStepData } from './flows.actions';
import { uniqueSteps } from './flows.helpers';
import type { FlowsState } from './types';

// Every journey of the app is declared here, literally. This is the one place a feature edits.
const initialState: FlowsState = {
	items: ['cleanup'],
	byId: {
		cleanup: { status: 'idle', steps: uniqueSteps(['select', 'cleaning', 'summary']), currentStep: null, data: {} },
	},
};

export const flowsReducer = createReducer(initialState, (builder) => {
	builder
		// reset the flow to its starting point
		.addCase(flowStart, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow) return;
			flow.status = 'active';
			flow.currentStep = flow.steps[0] ?? null;
			flow.data = {};
		})
		// the ONE writer of currentStep
		.addCase(flowSetCurrent, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow || !flow.steps.includes(action.payload.step)) return;
			flow.currentStep = action.payload.step;
		})
		.addCase(setStepData, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (!flow) return;
			const step = action.payload.step ?? flow.currentStep;
			if (!step) return;
			flow.data[step] = { ...flow.data[step], ...action.payload.patch };
		})
		// done and cancel change the status only; currentStep stays as it was
		.addCase(flowDone, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (flow) flow.status = 'completed';
		})
		.addCase(flowCancel, (state, action) => {
			const flow = state.byId[action.payload.flowId];
			if (flow) flow.status = 'cancelled';
		});
});
```

The guards here are data guards only: an unknown flow id, or a step the flow does not declare, has nowhere to be written. No case looks at `status` to decide whether an action counts; that is the feature listener's job.

### `src/store/flows/flows.selectors.ts`

```typescript
import type { RootState } from '@/store';
import type { FlowInstance, FlowStatus } from './types';

const EMPTY: Record<string, unknown> = {};

export const selectFlow = (state: RootState, flowId: string): FlowInstance | undefined => state.flows.byId[flowId];

export const selectCurrentStep = (state: RootState, flowId: string): string | null =>
	state.flows.byId[flowId]?.currentStep ?? null;

export const selectFlowStatus = (state: RootState, flowId: string): FlowStatus =>
	state.flows.byId[flowId]?.status ?? 'idle';

export const selectIsCurrentStep = (state: RootState, flowId: string, step: string): boolean =>
	state.flows.byId[flowId]?.currentStep === step;

export const selectStepData = (state: RootState, flowId: string, step: string): Record<string, unknown> =>
	state.flows.byId[flowId]?.data[step] ?? EMPTY;

export const selectStepIndex = (state: RootState, flowId: string): number => {
	const flow = state.flows.byId[flowId];
	return flow?.currentStep ? flow.steps.indexOf(flow.currentStep) : -1;
};

export const selectStepCount = (state: RootState, flowId: string): number => state.flows.byId[flowId]?.steps.length ?? 0;
```

A feature listener, selector or component reads a flow through these whenever they return what it needs: a selector that exists is reused. Anything they do not return may be read from `state.flows` directly.

### `src/store/flows/flows.hooks.ts`

```typescript
import { useAppDispatch, useAppSelector } from '@/store';
import { flowBack, flowCancel, flowGoto, flowNext, flowStart, setStepData } from './flows.actions';
import {
	selectCurrentStep,
	selectFlowStatus,
	selectIsCurrentStep,
	selectStepCount,
	selectStepData,
	selectStepIndex,
} from './flows.selectors';

/** A flow's navigation view and its intents, for the host component. */
export function useFlow(flowId: string) {
	const dispatch = useAppDispatch();
	const currentStep = useAppSelector((state) => selectCurrentStep(state, flowId));
	const status = useAppSelector((state) => selectFlowStatus(state, flowId));
	const stepIndex = useAppSelector((state) => selectStepIndex(state, flowId));
	const total = useAppSelector((state) => selectStepCount(state, flowId));

	return {
		currentStep,
		status,
		stepIndex,
		total,
		isFirst: stepIndex <= 0,
		isLast: total > 0 && stepIndex === total - 1,
		start: () => dispatch(flowStart({ flowId })),
		next: () => dispatch(flowNext({ flowId })),
		back: () => dispatch(flowBack({ flowId })),
		goTo: (step: string) => dispatch(flowGoto({ flowId, step })),
		cancel: () => dispatch(flowCancel({ flowId })),
	};
}

/** One step's view: is it the current one, its intake, and the intents a step uses. */
export function useFlowStep(flowId: string, step: string) {
	const dispatch = useAppDispatch();
	const isActive = useAppSelector((state) => selectIsCurrentStep(state, flowId, step));
	const data = useAppSelector((state) => selectStepData(state, flowId, step));

	return {
		isActive,
		data,
		setData: (patch: Record<string, unknown>) => dispatch(setStepData({ flowId, step, patch })),
		next: () => dispatch(flowNext({ flowId })),
		back: () => dispatch(flowBack({ flowId })),
	};
}
```

`data` is `Record<string, unknown>` in the engine. A feature gives its steps real types in its own branch: an interface per step in the feature's `types.ts`, and one feature selector per step that reads `selectStepData` and returns that interface (`selectIdentityIntake(state): IdentityIntake`). Step components and the listener read the typed selector, never the raw bag.

## Surviving a Refresh

A journey that must return to the same step, with its entries, after a refresh uses the store's session persistence. It is the same recipe as any saved state ([building-ripe-store → SKILL.md, The Store Root](../building-ripe-store/SKILL.md#the-store-root-reducer-map-rootstate-makestore)); the engine does not change.

1. **Save from a listener.** One entry in the feature's listener watches the flow's own actions and writes the flow through an `api/` front. Save while the flow is active; remove the saved copy when it completes or is cancelled.

```typescript
// src/store/cleanup/cleanup.listener.ts (excerpt)
{
	matcher: isFlowAction,   // const isFlowAction = isAnyOf(flowStart, flowSetCurrent, setStepData, flowDone, flowCancel);
	effect: (action, api) => {
		if (!isFlowAction(action) || !isMine(action.payload.flowId)) return;
		const flow = selectFlow(api.getState(), FLOW_ID);
		if (!flow) return;
		const result = flow.status === 'active' ? saveJourney(FLOW_ID, flow) : forgetJourney(FLOW_ID);
		if (!result.ok) {
			reportFailure('cleanup/saveJourney', result.reason);
			api.dispatch(cleanupSaveFailed({ reason: result.reason }));
		}
	},
},
```

2. **One shared `api/` file fronts the storage module.** `saveJourney` and `forgetJourney` live in `src/shared/api/journeyStorage.ts` and call the persistence module in `lib/modules/persistence/`. Every journey that survives a refresh calls this one file with its own `flowId`; a feature does not get its own copy. The listener never imports the module and never touches `localStorage`.

3. **The boot reads it back, once.** `main.tsx` reads the saved copy through the persistence module and passes it to `makeStore` as `preloadedState` (`restoreFrom`). There is no restore action. The saved flow arrives as `flows.byId[id]`, already `active` on its step.

4. **Restore only what a refresh may keep.** Keep `status`, `currentStep` and `data`. The step list comes from the declaration, not from the saved copy, so a release that changes the steps is not overridden by an old save; a saved `currentStep` the declaration no longer has drops the save. Anything in flight when the page closed (a running check, a pending request) is not restored as running: `restoreFrom` writes it back as not started, and the step's entry listener starts it again.

5. **The route-start listener does not restart a restored flow.** An address never restarts an `active` flow for the same entity, so a refresh on a step URL finds the flow `active` and leaves it alone. (A journey about one entity starts again when the address names a different entity: [creating-a-flow.md](creating-a-flow.md#one-journey-per-entity).) The listener starts the flow when it is `idle`, and starts a fresh run from the journey's root address when the last run is `completed` or `cancelled`. The URL stays a projection of the flow.

If the feature has its own branch (R2), save and restore it the same way, with the same rule for in-flight work.
