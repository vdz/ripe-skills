import { fill, text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useAppSelector } from '@/store';
import { selectPhotoAccepted, selectPhotoCheckFailed, selectPhotoChecking, selectPhotoId } from '@/store/capture/capture.selectors';
import { CAPTURE_FLOW_ID, STEP } from '@/store/capture/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CaptureConfirmStepWrapper } from './CaptureConfirmStep.styled';

/** The last step of the capture journey: the photo that was taken and what the server said about it, with a way back to take it again.
 *  Its entry listener starts the check of the server and stores the answer; this component shows it. */
export function CaptureConfirmStep() {
	// ═══ SETUP ═══
	const { isActive, next, back } = useFlowStep(CAPTURE_FLOW_ID, STEP.confirm);
	const photoId = useAppSelector(selectPhotoId);
	const accepted = useAppSelector(selectPhotoAccepted);
	const failed = useAppSelector(selectPhotoCheckFailed);
	const checking = useAppSelector(selectPhotoChecking);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CaptureConfirmStepWrapper data-testid="capture-confirm-step">
			{photoId !== null && <Message data-testid="capture-confirm-step-message">{fill(text.capture.confirm.message, { id: photoId })}</Message>}
			{checking && <Message data-testid="capture-confirm-step-checking">{text.capture.confirm.checking}</Message>}
			{accepted === false && <Message data-testid="capture-confirm-step-refused">{text.capture.confirm.refused}</Message>}
			{failed && <Message data-testid="capture-confirm-step-check-failed">{text.capture.confirm.checkFailed}</Message>}
			<Button type="button" data-testid="capture-confirm-step-retake" onClick={() => back()}>
				{text.capture.confirm.retake}
			</Button>
			<Button type="button" data-testid="capture-confirm-step-done" disabled={accepted !== true} onClick={() => next()}>
				{text.capture.confirm.done}
			</Button>
		</CaptureConfirmStepWrapper>
	);
}
