import { fill, text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppSelector } from '@/store';
import { selectCleanupFreedGB } from '@/store/cleanup/cleanup.selectors';
import { CLEANUP_FLOW_ID, STEP } from '@/store/cleanup/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CleanupSummaryStepWrapper } from './CleanupSummaryStep.styled';

/** The last step of the cleanup journey: the space the cleanup freed. */
export function CleanupSummaryStep() {
	// ═══ SETUP ═══
	const { isActive, next } = useFlowStep(CLEANUP_FLOW_ID, STEP.summary);
	const freedGB = useAppSelector(selectCleanupFreedGB);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CleanupSummaryStepWrapper data-testid="cleanup-summary-step">
			{freedGB !== null && <Message data-testid="cleanup-summary-step-freed">{fill(text.cleanup.summary.freed, { gb: freedGB })}</Message>}
			<Button type="button" data-testid="cleanup-summary-step-done" onClick={() => next()}>
				{text.cleanup.summary.done}
			</Button>
		</CleanupSummaryStepWrapper>
	);
}
