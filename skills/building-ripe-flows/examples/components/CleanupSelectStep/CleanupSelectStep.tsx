import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { selectTargetToggleRequested } from '@/store/cleanup/cleanup.actions';
import { selectCleanupOptions, selectCleanupTargets } from '@/store/cleanup/cleanup.selectors';
import { CLEANUP_FLOW_ID, STEP } from '@/store/cleanup/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CleanupSelectStepWrapper } from './CleanupSelectStep.styled';

/** The first step of the cleanup journey: what to clean. A tap on a target asks for the toggle; the listener stores the result. */
export function CleanupSelectStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(CLEANUP_FLOW_ID, STEP.select);
	const targets = useAppSelector(selectCleanupTargets);
	const options = useAppSelector(selectCleanupOptions);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CleanupSelectStepWrapper data-testid="cleanup-select-step">
			<Message data-testid="cleanup-select-step-message">{text.cleanup.select.message}</Message>
			{options.map(({ target, selected }) => (
				<Button
					key={target}
					type="button"
					data-testid={`cleanup-select-step-${target}`}
					data-selected={selected}
					onClick={() => dispatch(selectTargetToggleRequested({ target }))}
				>
					{text.cleanup.select.targets[target]}
				</Button>
			))}
			<Button type="button" data-testid="cleanup-select-step-clean" disabled={targets.length === 0} onClick={() => next()}>
				{text.cleanup.select.clean}
			</Button>
		</CleanupSelectStepWrapper>
	);
}
