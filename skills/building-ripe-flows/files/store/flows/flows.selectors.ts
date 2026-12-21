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

export const selectFlowEntity = (state: RootState, flowId: string): string | null => state.flows.byId[flowId]?.entity ?? null;

export const selectStepIndex = (state: RootState, flowId: string): number => {
	const flow = state.flows.byId[flowId];
	return flow?.currentStep ? flow.steps.indexOf(flow.currentStep) : -1;
};

export const selectStepCount = (state: RootState, flowId: string): number => state.flows.byId[flowId]?.steps.length ?? 0;
