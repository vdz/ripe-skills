import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { CAPTURE_FLOW_ID, STEP } from '@/store/capture/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { CaptureIntroStepWrapper } from './CaptureIntroStep.styled';

/** The first step of the capture journey: what is about to happen, and the start. */
export function CaptureIntroStep() {
	// ═══ SETUP ═══
	const { isActive, next } = useFlowStep(CAPTURE_FLOW_ID, STEP.intro);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<CaptureIntroStepWrapper data-testid="capture-intro-step">
			<Message data-testid="capture-intro-step-message">{text.capture.intro.message}</Message>
			<Button type="button" data-testid="capture-intro-step-start" onClick={() => next()}>
				{text.capture.intro.start}
			</Button>
		</CaptureIntroStepWrapper>
	);
}
