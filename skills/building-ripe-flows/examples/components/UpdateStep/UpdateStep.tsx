import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppDispatch, useAppSelector } from '@/store';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { updateInstallRequested } from '@/store/troubleshoot/troubleshoot.actions';
import { selectUpdateFailed, selectUpdateInstalling } from '@/store/troubleshoot/troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID } from '@/store/troubleshoot/types';
import { UpdateStepWrapper } from './UpdateStep.styled';

/** The update step: install the update, or skip it. While the install runs, both buttons wait. */
export function UpdateStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive, next } = useFlowStep(TROUBLESHOOT_FLOW_ID, STEP.update);
	const installing = useAppSelector(selectUpdateInstalling);
	const failed = useAppSelector(selectUpdateFailed);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<UpdateStepWrapper data-testid="update-step">
			<Message data-testid="update-step-message">{text.troubleshoot.update.message}</Message>
			{installing && <Message data-testid="update-step-installing">{text.troubleshoot.update.installing}</Message>}
			{failed && <Message data-testid="update-step-failed">{text.troubleshoot.update.failed}</Message>}
			<Button type="button" data-testid="update-step-install" disabled={installing} onClick={() => dispatch(updateInstallRequested())}>
				{text.troubleshoot.update.install}
			</Button>
			<Button type="button" data-testid="update-step-skip" disabled={installing} onClick={() => next()}>
				{text.troubleshoot.update.skip}
			</Button>
		</UpdateStepWrapper>
	);
}
