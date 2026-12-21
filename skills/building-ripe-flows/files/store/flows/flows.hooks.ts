import { useAppDispatch, useAppSelector } from '@/store';
import { flowBack, flowCancel, flowNext, flowStart, setStepData } from './flows.actions';
import {
	selectCurrentStep,
	selectFlowStatus,
	selectIsCurrentStep,
	selectStepCount,
	selectStepData,
	selectStepIndex,
} from './flows.selectors';

/** A flow's position and the requests a host component dispatches. */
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
		stepNumber: stepIndex + 1,
		total,
		isFirst: stepIndex <= 0,
		isLast: total > 0 && stepIndex === total - 1,
		start: () => dispatch(flowStart({ flowId })),
		next: () => dispatch(flowNext({ flowId })),
		back: () => dispatch(flowBack({ flowId })),
		cancel: () => dispatch(flowCancel({ flowId })),
	};
}

/** One step's view: is it the current one, its data, and the requests a step dispatches. */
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
