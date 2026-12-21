import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppSelector } from '@/store';
import { selectCleanupFailed } from '@/store/cleanup/cleanup.selectors';
import { CLEANUP_FLOW_ID, STEP } from '@/store/cleanup/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CleaningStepWrapper } from './CleaningStep.styled';

/** The cleaning step. Its entry listener does the work; a failed cleanup shows a way back. */
export function CleaningStep() {
	// ═══ SETUP ═══
	const { isActive, back } = useFlowStep(CLEANUP_FLOW_ID, STEP.cleaning);
	const failed = useAppSelector(selectCleanupFailed);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CleaningStepWrapper data-testid="cleaning-step">
			<Message data-testid="cleaning-step-message">{text.cleanup.cleaning.message}</Message>
			{failed && <Message data-testid="cleaning-step-failed">{text.cleanup.cleaning.failed}</Message>}
			{failed && (
				<Button type="button" data-testid="cleaning-step-back" onClick={() => back()}>
					{text.cleanup.cleaning.back}
				</Button>
			)}
		</CleaningStepWrapper>
	);
}
