import { fill, text } from '@/assets/locales';
import { Message } from '@/components/Message';
import { useAppSelector } from '@/store';
import { selectPhotoId } from '@/store/capture/capture.selectors';
import { CAPTURE_FLOW_ID } from '@/store/capture/types';
import { selectFlowStatus } from '@/store/flows/flows.selectors';
import { CaptureResultWrapper } from './CaptureResult.styled';

/** What the user sees after the run is done. It is not a step: the flow shows no step once it has ended. */
export function CaptureResult() {
	// ═══ SETUP ═══
	const status = useAppSelector((state) => selectFlowStatus(state, CAPTURE_FLOW_ID));
	const photoId = useAppSelector(selectPhotoId);

	// ═══ RETURN ═══
	if (status !== 'completed') return null;
	return (
		<CaptureResultWrapper data-testid="capture-result">
			{photoId !== null && <Message data-testid="capture-result-message">{fill(text.capture.result.saved, { id: photoId })}</Message>}
		</CaptureResultWrapper>
	);
}
