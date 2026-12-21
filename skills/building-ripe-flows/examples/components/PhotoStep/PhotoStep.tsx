import { text } from '@/assets/locales';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { useStartOnActivation } from '@/hooks/useStartOnActivation';
import { attachPreview } from '@/lib/modules/camera';
import { useAppDispatch, useAppSelector } from '@/store';
import { photoTakeRequested, previewRetryRequested } from '@/store/capture/capture.actions';
import { selectPhotoFailed, selectPhotoTakeDisabled, selectPhotoTaking, selectPreview } from '@/store/capture/capture.selectors';
import { CAPTURE_FLOW_ID, STEP } from '@/store/capture/types';
import { useFlowStep } from '@/store/flows/flows.hooks';
import { PhotoStepVideo, PhotoStepWrapper } from './PhotoStep.styled';

/** The photo step. Its entry listener opens the camera and stores where the preview stands; this component shows the open camera. */
export function PhotoStep() {
	// ═══ SETUP ═══
	const dispatch = useAppDispatch();
	const { isActive } = useFlowStep(CAPTURE_FLOW_ID, STEP.photo);
	const preview = useAppSelector(selectPreview);
	const taking = useAppSelector(selectPhotoTaking);
	const failed = useAppSelector(selectPhotoFailed);
	const takeDisabled = useAppSelector(selectPhotoTakeDisabled);
	// the video is on the page only while the camera is open, so the preview is attached exactly then
	const videoRef = useStartOnActivation(attachPreview);

	// ═══ RETURN ═══
	if (!isActive) return null;
	return (
		<PhotoStepWrapper data-testid="photo-step" data-preview={preview}>
			{preview === 'opening' && <Message data-testid="photo-step-opening">{text.capture.photo.opening}</Message>}
			{preview === 'open' && <PhotoStepVideo ref={videoRef} data-testid="photo-step-video" autoPlay playsInline muted />}
			{preview === 'failed' && <Message data-testid="photo-step-preview-failed">{text.capture.photo.previewFailed}</Message>}
			{preview === 'failed' && (
				<Button type="button" data-testid="photo-step-retry" onClick={() => dispatch(previewRetryRequested())}>
					{text.capture.photo.retry}
				</Button>
			)}
			{taking && <Message data-testid="photo-step-taking">{text.capture.photo.taking}</Message>}
			{failed && <Message data-testid="photo-step-failed">{text.capture.photo.failed}</Message>}
			<Button type="button" data-testid="photo-step-take" disabled={takeDisabled} onClick={() => dispatch(photoTakeRequested())}>
				{text.capture.photo.take}
			</Button>
		</PhotoStepWrapper>
	);
}
