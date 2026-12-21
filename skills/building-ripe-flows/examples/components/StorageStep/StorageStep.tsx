import { fill, text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { CleaningStep } from '@/components/CleaningStep';
import { CleanupSelectStep } from '@/components/CleanupSelectStep';
import { CleanupSummaryStep } from '@/components/CleanupSummaryStep';
import { FlowHost } from '@/components/FlowHost';
import { useAppDispatch, useAppSelector } from '@/store';
import { CLEANUP_FLOW_ID } from '@/store/cleanup/types';
import { selectFlowStatus } from '@/store/flows/flows.selectors';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { storageCleanupRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { selectFreedGB } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { StorageStepWrapper } from './StorageStep.styled';

/** The storage step. The cleanup is a flow of its own, shown inline; while it runs, the buttons of this step wait. */
export function StorageStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.storage);
	const freedGB = useAppSelector(selectFreedGB);
	const cleanupStatus = useAppSelector((state) => selectFlowStatus(state, CLEANUP_FLOW_ID));

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<StorageStepWrapper data-testid="storage-step" data-cleanup={cleanupStatus}>
			<Message data-testid="storage-step-message">{text.troubleshoot.storage.message}</Message>
			{freedGB !== null && <Message data-testid="storage-step-freed">{fill(text.troubleshoot.storage.freed, { gb: freedGB })}</Message>}
			<Button type="button" data-testid="storage-step-cleanup" disabled={cleanupStatus === 'active'} onClick={() => dispatch(storageCleanupRequested())}>
				{text.troubleshoot.storage.cleanup}
			</Button>
			<Button type="button" data-testid="storage-step-continue" disabled={cleanupStatus === 'active'} onClick={() => next()}>
				{text.troubleshoot.storage.continue}
			</Button>
			<FlowHost flowId={CLEANUP_FLOW_ID}>
				<CleanupSelectStep />
				<CleaningStep />
				<CleanupSummaryStep />
			</FlowHost>
		</StorageStepWrapper>
	);
}
